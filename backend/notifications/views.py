from rest_framework import viewsets
from .models import Notification, AIChatHistory
from .serializers import NotificationSerializer, AIChatHistorySerializer

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all().order_by('-created_at')
    serializer_class = NotificationSerializer

class AIChatHistoryViewSet(viewsets.ModelViewSet):
    queryset = AIChatHistory.objects.all().order_by('-timestamp')
    serializer_class = AIChatHistorySerializer