from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.conf import settings
from .models import FreelancerProfile, CompanyProfile
from .serializers import FreelancerProfileSerializer, CompanyProfileSerializer, RegisterSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer
from .models import User

# Import hàm AI từ service
from ai_engine.services import process_cv_with_ai, generate_bio_with_ai, suggest_skills_with_ai

import uuid
import urllib.request
import urllib.error
import json
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

class GoogleLoginView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        token = request.data.get('token')
        role_param = request.data.get('role', 'FREELANCER')  # fallback if missing
        action = request.data.get('action', 'login') # 'register' hoặc 'login'
        
        if not token:
            return Response({'error': 'No token provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Frontend gửi lên Access Token, thay vì kiểm tra ID Token ta sẽ gọi API của Google
            req = urllib.request.Request('https://www.googleapis.com/oauth2/v3/userinfo')
            req.add_header('Authorization', f'Bearer {token}')
            
            with urllib.request.urlopen(req) as response:
                user_info = json.loads(response.read().decode())
                
            email = user_info.get('email')
            full_name = user_info.get('name', '')
            
            if not email:
                return Response({'error': 'Cannot retrieve email from Google'}, status=status.HTTP_400_BAD_REQUEST)
            
            email = email.lower()

            # Kiểm tra xem user có tồn tại bằng email này chưa
            user = User.objects.filter(email__iexact=email).first()

            if action == 'register':
                if user:
                    return Response({'error': 'Email này đã tồn tại. Vui lòng chuyển sang trang Đăng nhập.'}, status=status.HTTP_400_BAD_REQUEST)
                # Tạo user mới nếu chưa tồn tại
                base_username = email.split('@')[0]
                random_suffix = str(uuid.uuid4())[:6]
                username = f"{base_username}_{random_suffix}"
                
                # Đảm bảo role là text hợp lệ
                role_upper = role_param.upper()
                if role_upper not in [User.Role.FREELANCER, User.Role.CLIENT]:
                    role_upper = User.Role.FREELANCER
                    
                user = User.objects.create(
                    username=username,
                    email=email,
                    role=role_upper
                )
                user.set_unusable_password()  # Không dùng password vì là social login
                user.save()
                
                # Tạo profile tương ứng với role (logic copy từ serializer)
                if role_upper == User.Role.FREELANCER:
                    FreelancerProfile.objects.create(
                        user=user,
                        full_name=full_name
                    )
                elif role_upper == User.Role.CLIENT:
                    CompanyProfile.objects.create(
                        user=user,
                        company_name=full_name
                    )
            elif action == 'login':
                if not user:
                    return Response({'error': 'Tài khoản chưa tồn tại. Vui lòng đăng ký trước.'}, status=status.HTTP_400_BAD_REQUEST)

            # Tạo JWT Token cho tài khoản này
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

        except urllib.error.HTTPError as e:
            # Invalid token
            return Response({'error': 'Invalid Google token'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class FreelancerProfileViewSet(viewsets.ModelViewSet):
    queryset = FreelancerProfile.objects.all()
    serializer_class = FreelancerProfileSerializer

    # API Custom: /api/freelancers/{id}/extract_cv/
    @action(detail=True, methods=['post'])
    def extract_cv(self, request, pk=None):
        profile = self.get_object()
        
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
    def generate_bio(self, request, pk=None):
        profile = self.get_object()
        result = generate_bio_with_ai(profile)
        if result.get("status") == "success":
            return Response(result, status=status.HTTP_200_OK)
        return Response(result, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def suggest_skills(self, request, pk=None):
        profile = self.get_object()
        result = suggest_skills_with_ai(profile)
        if result.get("status") == "success":
            return Response(result, status=status.HTTP_200_OK)
        return Response(result, status=status.HTTP_400_BAD_REQUEST)

class CompanyProfileViewSet(viewsets.ModelViewSet):
    queryset = CompanyProfile.objects.all()
    serializer_class = CompanyProfileSerializer
    
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer