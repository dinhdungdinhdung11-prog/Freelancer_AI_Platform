from django.db import models
from django.conf import settings

# Class định nghĩa dữ liệu (Model/Entity) cho ChatMessage
class ChatMessage(models.Model):
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField(null=True, blank=True)
    image = models.ImageField(upload_to='chat_images/', null=True, blank=True)
    file = models.FileField(upload_to='chat_files/', null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    # Lớp Meta chứa thông tin cấu hình cho class này
    class Meta:
        ordering = ['created_at']

    # Hàm trả về chuỗi đại diện cho object
    def __str__(self):
        return f"From {self.sender} to {self.receiver} at {self.created_at}"
