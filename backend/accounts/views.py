from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import FreelancerProfile, CompanyProfile
from .serializers import FreelancerProfileSerializer, CompanyProfileSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer

# Import hàm AI từ service
from ai_engine.services import process_cv_with_ai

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

class CompanyProfileViewSet(viewsets.ModelViewSet):
    queryset = CompanyProfile.objects.all()
    serializer_class = CompanyProfileSerializer
    
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer