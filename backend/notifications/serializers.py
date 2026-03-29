from rest_framework import serializers
from .models import Notification, AIChatHistory

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'message', 'is_read', 'created_at']
        read_only_fields = ['created_at']

class AIChatHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = AIChatHistory
        fields = ['id', 'user', 'user_message', 'ai_response', 'timestamp']
        read_only_fields = ['timestamp']