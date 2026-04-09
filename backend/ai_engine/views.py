from rest_framework import viewsets
from .models import AIAnalysis
from .serializers import AIAnalysisSerializer
from .services import get_ai_chat_response
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

class AIAnalysisViewSet(viewsets.ModelViewSet):
    queryset = AIAnalysis.objects.all()
    serializer_class = AIAnalysisSerializer
    
class ChatWithAIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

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