from rest_framework import serializers
from .models import ChatMessage
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.ReadOnlyField(source='sender.username')
    receiver_name = serializers.ReadOnlyField(source='receiver.username')

    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'receiver', 'content', 'is_read', 'created_at', 'sender_name', 'receiver_name']
        read_only_fields = ['sender', 'created_at']

class ConversationSerializer(serializers.Serializer):
    other_user_id = serializers.IntegerField()
    other_user_name = serializers.CharField()
    last_message = serializers.CharField()
    timestamp = serializers.DateTimeField()
    unread_count = serializers.IntegerField()
