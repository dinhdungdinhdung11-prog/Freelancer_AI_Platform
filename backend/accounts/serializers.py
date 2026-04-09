from rest_framework import serializers
from .models import User, FreelancerProfile, CompanyProfile, Industry
from jobs.models import Job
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

class CreatableSlugRelatedField(serializers.SlugRelatedField):
    def to_internal_value(self, data):
        try:
            # Thử tìm xem ngành nghề này có trong DB chưa
            return self.get_queryset().get_or_create(**{self.slug_field: data})[0]
        except (TypeError, ValueError):
            self.fail('invalid')

class BasicJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = Job
        # Liệt kê các trường bạn muốn hiện trên React
        fields = ['id', 'title', 'budget'] 
        # (Lưu ý: Phần skills có thể thêm sau nếu đã set up quan hệ Many-to-Many hoặc qua bảng trung gian JobRequirement)

class CompanyProfileSerializer(serializers.ModelSerializer):
    user_info = UserSerializer(source='user', read_only=True)

    industries = CreatableSlugRelatedField(
        many=True,
        slug_field='name',
        queryset=Industry.objects.all(),
        required=False
    )
    
    jobs = serializers.SerializerMethodField()

    class Meta:
        model = CompanyProfile
        fields = [
            'id', 'user', 'user_info', 'company_name', 'logo', 
            'industries', 'website', 'description', 
            'slogan', 'phone', 'address', 'founded_year', 'size',
            'facebook', 'linkedin', 'twitter', 'jobs'
        ]

    def get_jobs(self, obj):
        try:
            # Sửa ở đây: Thay obj.user thành obj
            user_jobs = Job.objects.filter(client=obj) 
            return BasicJobSerializer(user_jobs, many=True).data
        except Exception as e:
            print(f"Lỗi lấy Job của công ty {obj.company_name}:", e)
            return []

    def update(self, instance, validated_data):
        # 1. Lấy danh sách industries mới từ dữ liệu gửi lên
        new_industries = validated_data.pop('industries', None)
        
        # 2. Cập nhật các trường thông thường (tên, website, address...)
        instance = super().update(instance, validated_data)

        # 3. ÉP DJANGO CẬP NHẬT LẠI DANH SÁCH TAGS
        if new_industries is not None:
            # .set() sẽ xóa sạch các liên kết cũ và thay bằng danh sách mới hoàn toàn
            instance.industries.set(new_industries)
            
        return instance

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