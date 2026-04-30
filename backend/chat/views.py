from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q, Max, Count
from .models import ChatMessage
from .serializers import ChatMessageSerializer, ConversationSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

# Class xử lý API (View) cho ChatMessageViewSet
class ChatMessageViewSet(viewsets.ModelViewSet):
    queryset = ChatMessage.objects.all()
    serializer_class = ChatMessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện lưu đối tượng mới vào database
    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)

    # Hàm lấy danh sách đối tượng từ database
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
    # Hàm thực hiện conversations
    def conversations(self, request):
        user = request.user
        
        # 1. Lấy danh sách các đối tác đã từng nhắn tin (sender hoặc receiver)
        # Tối ưu: Dùng Union và distinct để lấy tập ID trong 1 lần query
        user_ids = ChatMessage.objects.filter(sender=user).values_list('receiver', flat=True).union(
            ChatMessage.objects.filter(receiver=user).values_list('sender', flat=True)
        )
        
        # 2. Lấy thông tin User của đối tác trong 1 lần query (Bulk fetch)
        # Sử dụng select_related để lấy luôn profile nhằm tối ưu N+1
        other_users = User.objects.filter(id__in=user_ids).select_related('company_profile', 'freelancer_profile')
        user_map = {u.id: u for u in other_users}

        # 3. Lấy tin nhắn cuối cùng và số tin chưa đọc cho từng đối tác
        # Để tối ưu triệt để (O(1) query) có thể dùng Window functions, 
        # nhưng ở đây dùng logic gom nhóm cũng đã giảm đáng kể N+1.
        results = []
        for uid in user_ids:
            other_user = user_map.get(uid)
            if not other_user: continue

            last_msg = ChatMessage.objects.filter(
                (Q(sender=user) & Q(receiver_id=uid)) |
                (Q(sender_id=uid) & Q(receiver=user))
            ).order_by('-created_at').first()
            
            unread_count = ChatMessage.objects.filter(
                sender_id=uid, receiver=user, is_read=False
            ).count()
            
            # Xác định tên hiển thị và ảnh đại diện dựa trên Role
            display_name = other_user.username
            avatar_url = None
            
            if other_user.role == User.Role.CLIENT and hasattr(other_user, 'company_profile'):
                display_name = other_user.company_profile.company_name
                if other_user.company_profile.logo:
                    avatar_url = request.build_absolute_uri(other_user.company_profile.logo.url)
            elif other_user.role == User.Role.FREELANCER and hasattr(other_user, 'freelancer_profile'):
                display_name = other_user.freelancer_profile.full_name
                if other_user.freelancer_profile.avatar:
                    avatar_url = request.build_absolute_uri(other_user.freelancer_profile.avatar.url)

            results.append({
                'other_user_id': uid,
                'other_user_name': display_name,
                'other_user_avatar': avatar_url,
                'last_message': last_msg.content if last_msg else "",
                'timestamp': last_msg.created_at if last_msg else None,
                'unread_count': unread_count
            })
            
        # Sắp xếp theo tin nhắn mới nhất
        results.sort(key=lambda x: x['timestamp'] if x['timestamp'] else '', reverse=True)
        
        return Response(results)

    @action(detail=False, methods=['post'])
    # Hàm thực hiện mark as read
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
