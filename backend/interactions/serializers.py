from rest_framework import serializers
from .models import Review
from accounts.serializers import UserSerializer

# Class chuyển đổi dữ liệu (Serializer) cho Review
class ReviewSerializer(serializers.ModelSerializer):
    # Trường dữ liệu mở rộng (Serializer Field): reviewer_name
    reviewer_name = serializers.ReadOnlyField(source='reviewer.full_name')
    # Trường dữ liệu mở rộng (Serializer Field): reviewee_name
    reviewee_name = serializers.ReadOnlyField(source='reviewee.full_name')

    # Lớp Meta chứa thông tin cấu hình cho class này
    class Meta:
        model = Review
        fields = ['id', 'reviewer', 'reviewee', 'job', 'rating', 'comment', 'created_at', 'reviewer_name', 'reviewee_name']
        read_only_fields = ['reviewer', 'created_at']
