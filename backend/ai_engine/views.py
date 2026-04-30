from rest_framework import viewsets
from .models import AIAnalysis
from .serializers import AIAnalysisSerializer
from .services import get_ai_chat_response
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

# Class xử lý API (View) cho AIAnalysisViewSet
class AIAnalysisViewSet(viewsets.ModelViewSet):
    queryset = AIAnalysis.objects.all()
    serializer_class = AIAnalysisSerializer
    
# Class xử lý API (View) cho ChatWithAIView
class ChatWithAIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        user_message = request.data.get('user_message')
        
        if not user_message:
            return Response({"error": "Tin nhắn không được để trống."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Gọi hàm xử lý AI từ services.py
        result = get_ai_chat_response(request.user, user_message)
        
        if result["status"] == "success":
            return Response({"ai_response": result["ai_response"]}, status=status.HTTP_200_OK)
        else:
            return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Class xử lý API (View) cho AnalyzeCVView
class AnalyzeCVView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        from accounts.models import FreelancerProfile
        import os
        from django.conf import settings
        from .services import analyze_cv_strengths_weaknesses

        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            if not profile.cv_url:
                return Response({"error": "Bạn chưa tải CV lên hồ sơ. Vui lòng cập nhật CV tại trang cá nhân để AI có thể phân tích."}, status=status.HTTP_400_BAD_REQUEST)
            
            cv_path = profile.cv_url.path
            
            if not os.path.exists(cv_path):
                return Response({"error": "Không tìm thấy file CV trên máy chủ."}, status=status.HTTP_404_NOT_FOUND)
            
            result = analyze_cv_strengths_weaknesses(profile.id, cv_path)
            
            if result["status"] == "success":
                return Response({"analysis": result["analysis"]}, status=status.HTTP_200_OK)
            else:
                return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)