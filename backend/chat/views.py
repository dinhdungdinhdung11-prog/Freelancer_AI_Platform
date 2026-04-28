from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q, Max, Count
from .models import ChatMessage
from .serializers import ChatMessageSerializer, ConversationSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatMessageViewSet(viewsets.ModelViewSet):
    queryset = ChatMessage.objects.all()
    serializer_class = ChatMessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)

    def get_queryset(self):
        user = self.request.user
        other_user_id = self.request.query_params.get('other_user_id')
        if other_user_id:
            return ChatMessage.objects.filter(
                (Q(sender=user) & Q(receiver_id=other_user_id)) |
                (Q(sender_id=other_user_id) & Q(receiver=user))
            ).order_by('created_at')
        return ChatMessage.objects.filter(Q(sender=user) | Q(receiver=user))

    @action(detail=False, methods=['get'])
    def conversations(self, request):
        user = request.user
        
        # Lấy danh sách những người đã nhắn tin với user hiện tại
        sent_to = ChatMessage.objects.filter(sender=user).values_list('receiver', flat=True)
        received_from = ChatMessage.objects.filter(receiver=user).values_list('sender', flat=True)
        
        user_ids = set(list(sent_to) + list(received_from))
        
        results = []
        for uid in user_ids:
            other_user = User.objects.get(id=uid)
            last_msg = ChatMessage.objects.filter(
                (Q(sender=user) & Q(receiver=other_user)) |
                (Q(sender=other_user) & Q(receiver=user))
            ).last()
            
            unread_count = ChatMessage.objects.filter(
                sender=other_user, receiver=user, is_read=False
            ).count()
            
            results.append({
                'other_user_id': other_user.id,
                'other_user_name': getattr(other_user, 'full_name', other_user.username),
                'last_message': last_msg.content if last_msg else "",
                'timestamp': last_msg.created_at if last_msg else None,
                'unread_count': unread_count
            })
            
        # Sắp xếp theo tin nhắn mới nhất
        results.sort(key=lambda x: x['timestamp'] if x['timestamp'] else '', reverse=True)
        
        return Response(results)

    @action(detail=False, methods=['post'])
    def mark_as_read(self, request):
        other_user_id = request.data.get('other_user_id')
        if not other_user_id:
            return Response({"error": "Missing other_user_id"}, status=status.HTTP_400_BAD_REQUEST)
            
        ChatMessage.objects.filter(
            sender_id=other_user_id,
            receiver=request.user,
            is_read=False
        ).update(is_read=True)
        
        return Response({"status": "success"})
