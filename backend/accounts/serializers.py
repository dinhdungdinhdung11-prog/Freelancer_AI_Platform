from rest_framework import serializers
from .models import User, FreelancerProfile, CompanyProfile
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'first_name', 'last_name']
        # Đảm bảo không bao giờ trả password qua API
        extra_kwargs = {'password': {'write_only': True}}

class FreelancerProfileSerializer(serializers.ModelSerializer):
    # Lấy thêm thông tin user cơ bản để hiển thị
    user_info = UserSerializer(source='user', read_only=True)

    class Meta:
        model = FreelancerProfile
        fields = [
            'id', 'user', 'user_info', 'full_name', 'avatar', 
            'bio', 'cv_url', 'portfolio_url', 'ai_summary_report'
        ]

class CompanyProfileSerializer(serializers.ModelSerializer):
    user_info = UserSerializer(source='user', read_only=True)

    class Meta:
        model = CompanyProfile
        fields = [
            'id', 'user', 'user_info', 'company_name', 'logo', 
            'industry', 'website', 'description'
        ]

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Thêm các trường tùy chỉnh vào "payload" (phần dữ liệu mã hóa của token)
        token['role'] = user.role
        token['username'] = user.username

        return token

    def validate(self, attrs):
        # Hàm này định nghĩa những gì sẽ được trả về trong response JSON (không bị mã hóa)
        data = super().validate(attrs)
        
        data['role'] = self.user.role
        data['user_id'] = self.user.id
        data['username'] = self.user.username
        
        return data