from rest_framework import viewsets, status, generics, permissions
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.conf import settings
from .models import FreelancerProfile, CompanyProfile
from .serializers import FreelancerProfileSerializer, CompanyProfileSerializer, RegisterSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer
from .models import User
from .permissions import IsOwnerOrReadOnly

# Import hàm AI từ service
from ai_engine.services import process_cv_with_ai, generate_bio_with_ai, suggest_skills_with_ai

import requests
import uuid
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

# Class xử lý API (View) cho GoogleLoginView
class GoogleLoginView(APIView):
    permission_classes = (AllowAny,)

    # Hàm thực hiện post
    def post(self, request):
        token = request.data.get('token')
        role_param = request.data.get('role', 'FREELANCER')  # fallback if missing
        action = request.data.get('action', 'login') # 'register' hoặc 'login'
        
        if not token:
            return Response({'error': 'No token provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Thử lấy thông tin qua UserInfo API (Access Token)
            response = requests.get(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                headers={'Authorization': f'Bearer {token}'},
                timeout=10
            )
            
            user_info = {}
            if response.ok:
                user_info = response.json()
            else:
                # Nếu Access Token không được, thử coi đó là ID Token (dành cho một số cấu hình thư viện khác)
                # Lưu ý: Ở đây chúng ta tạm thời chỉ log lại để debug nếu UserInfo thất bại
                error_detail = response.json() if response.content else "No response body"
                print(f"--- GOOGLE USERINFO ERROR: {response.status_code} ---")
                print(error_detail)
                return Response({
                    'error': 'Google từ chối mã xác thực này. Hãy đảm bảo bạn đã thêm localhost:5173 vào Authorized origins.',
                    'detail': error_detail
                }, status=status.HTTP_401_UNAUTHORIZED)
            email = user_info.get('email')
            full_name = user_info.get('name', '')
            
            if not email:
                return Response({'error': 'Không thể lấy email từ Google.'}, status=status.HTTP_400_BAD_REQUEST)
            
            email = email.lower()

            # Kiểm tra xem user có tồn tại bằng email này chưa
            user = User.objects.filter(email__iexact=email).first()

            if action == 'register':
                if user:
                    return Response({'error': 'Email này đã tồn tại. Vui lòng chuyển sang trang Đăng nhập.'}, status=status.HTTP_400_BAD_REQUEST)
                
                # Tạo user mới
                base_username = email.split('@')[0]
                random_suffix = str(uuid.uuid4())[:6]
                username = f"{base_username}_{random_suffix}"
                
                role_upper = role_param.upper()
                if role_upper not in [User.Role.FREELANCER, User.Role.CLIENT]:
                    role_upper = User.Role.FREELANCER
                    
                user = User.objects.create(
                    username=username,
                    email=email,
                    role=role_upper
                )
                user.set_unusable_password()
                user.save()
                
                if role_upper == User.Role.FREELANCER:
                    FreelancerProfile.objects.create(user=user, full_name=full_name)
                elif role_upper == User.Role.CLIENT:
                    CompanyProfile.objects.create(user=user, company_name=full_name)
                    
            elif action == 'login':
                if not user:
                    return Response({'error': 'Tài khoản chưa tồn tại. Vui lòng đăng ký trước.'}, status=status.HTTP_400_BAD_REQUEST)
                
                # Kiểm tra vai trò của người dùng có khớp với vai trò đang chọn không
                role_upper = role_param.upper()
                if user.role != role_upper:
                    actual_role = "Freelancer" if user.role == "FREELANCER" else "Client"
                    return Response({
                        'error': f'Tài khoản này đã được đăng ký với vai trò {actual_role}. Vui lòng chọn đúng vai trò để đăng nhập.'
                    }, status=status.HTTP_403_FORBIDDEN)

            # Tạo JWT Token
            refresh = RefreshToken.for_user(user)

            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'role': user.role
                }
            }, status=status.HTTP_200_OK)

        except requests.exceptions.RequestException as e:
            return Response({'error': f'Lỗi kết nối tới Google: {str(e)}'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Class xử lý API (View) cho FreelancerProfileViewSet
class FreelancerProfileViewSet(viewsets.ModelViewSet):
    queryset = FreelancerProfile.objects.all()
    serializer_class = FreelancerProfileSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    # API Custom: /api/freelancers/{id}/extract_cv/
    @action(detail=True, methods=['post'])
    # Hàm thực hiện extract cv
    def extract_cv(self, request, pk=None):
        profile = self.get_object()
        
        # Kiểm tra quyền: Chỉ chủ sở hữu mới được extract CV của chính mình
        if profile.user != request.user:
            return Response({"error": "Bạn không có quyền thực hiện hành động này."}, status=status.HTTP_403_FORBIDDEN)
        
        if not profile.cv_url:
            return Response({"error": "Chưa có CV để phân tích"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            # Lấy đường dẫn vật lý thực tế của file PDF trên máy
            cv_absolute_path = profile.cv_url.path
            
            # Gọi hàm xử lý AI và chờ kết quả
            ai_result = process_cv_with_ai(profile.id, cv_absolute_path)
            
            if ai_result.get("status") == "success":
                return Response(ai_result, status=status.HTTP_200_OK)
            else:
                return Response(ai_result, status=status.HTTP_400_BAD_REQUEST)
                
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    # Hàm thực hiện generate bio
    def generate_bio(self, request, pk=None):
        profile = self.get_object()
        if profile.user != request.user:
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        result = generate_bio_with_ai(profile)
        if result.get("status") == "success":
            return Response(result, status=status.HTTP_200_OK)
        return Response(result, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    # Hàm thực hiện suggest skills
    def suggest_skills(self, request, pk=None):
        profile = self.get_object()
        if profile.user != request.user:
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        result = suggest_skills_with_ai(profile)
        if result.get("status") == "success":
            return Response(result, status=status.HTTP_200_OK)
        return Response(result, status=status.HTTP_400_BAD_REQUEST)

# Class xử lý API (View) cho CompanyProfileViewSet
class CompanyProfileViewSet(viewsets.ModelViewSet):
    queryset = CompanyProfile.objects.all()
    serializer_class = CompanyProfileSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    
# Class xử lý API (View) cho CustomTokenObtainPairView
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

# Class xử lý API (View) cho RegisterView
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer

class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')

        if not old_password or not new_password:
            return Response({"error": "Vui lòng cung cấp đầy đủ mật khẩu cũ và mới."}, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(old_password):
            return Response({"error": "Mật khẩu cũ không chính xác."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user.set_password(new_password)
            user.save()
            return Response({"message": "Đổi mật khẩu thành công!"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)