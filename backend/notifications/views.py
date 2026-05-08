from rest_framework import viewsets, permissions
from .models import Notification, AIChatHistory
from .serializers import NotificationSerializer, AIChatHistorySerializer

# Class xử lý API (View) cho NotificationViewSet
class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    # 1. BẢO VỆ API: Chỉ người đã đăng nhập (có token) mới được gọi API này
    permission_classes = [permissions.IsAuthenticated]

    # 2. LỌC DỮ LIỆU: Thay vì trả về toàn bộ, chỉ trả về thông báo của chính user đang gọi API
    def get_queryset(self):
        # self.request.user chứa thông tin của người đang giữ cái JWT Token
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')

    # (Tùy chọn) 3. TỰ ĐỘNG GÁN USER KHI TẠO THÔNG BÁO:
    # Đảm bảo ai tạo thông báo cũng không thể giả mạo gửi cho người khác
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# Class xử lý API (View) cho AIChatHistoryViewSet
class AIChatHistoryViewSet(viewsets.ModelViewSet):
    queryset = AIChatHistory.objects.all()
    serializer_class = AIChatHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    # Hàm lấy danh sách đối tượng từ database
    def get_queryset(self):
        return AIChatHistory.objects.filter(user=self.request.user).order_by('-timestamp')

    # Hàm thực hiện lưu đối tượng mới vào database
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)