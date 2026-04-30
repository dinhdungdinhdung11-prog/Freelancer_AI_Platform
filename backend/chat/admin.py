from django.contrib import admin
# import mô hình ChatMessage từ model.py
from .models import ChatMessage

# Đăng ký model ChatMessage vào admin site
# Điều này cho phép quản lý tin nhắn qua giao diện admin
@admin.register(ChatMessage)
# Class cấu hình giao diện Admin cho model ChatMessage
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ('sender', 'receiver', 'content', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('content',)
