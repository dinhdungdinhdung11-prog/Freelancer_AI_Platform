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

class RegisterSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    class Meta:
        model = User
        fields = ('username', 'password', 'email', 'role', 'full_name')
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email này đã được sử dụng. Mỗi email chỉ có thể đăng ký một tài khoản duy nhất (không thể dùng chung cho cả Freelancer và Client).")
        return value

    def validate_username(self, value):
        return value.lower()

    def create(self, validated_data):
        full_name = validated_data.pop('full_name', '')
        
        # Đảm bảo role in hoa để khớp với Database (FREELANCER / CLIENT)
        if 'role' in validated_data:
            validated_data['role'] = validated_data['role'].upper()
            
        # Tạo User (tự động băm password)
        user = User.objects.create_user(**validated_data)
        
        # Tự động tạo profile trống
        if user.role == User.Role.FREELANCER:
            FreelancerProfile.objects.create(user=user, full_name=full_name)
        elif user.role == User.Role.CLIENT:
            CompanyProfile.objects.create(user=user, company_name=full_name if full_name else user.username)
            
        return user

class FreelancerProfileSerializer(serializers.ModelSerializer):
    # Lấy thêm thông tin user cơ bản để hiển thị
    user_info = UserSerializer(source='user', read_only=True)
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    
    professional_title = serializers.CharField(source='ext_info.professional_title', allow_blank=True, required=False)
    hourly_rate = serializers.DecimalField(source='ext_info.hourly_rate', max_digits=10, decimal_places=2, allow_null=True, required=False)
    location = serializers.CharField(source='ext_info.location', allow_blank=True, required=False)
    skills = serializers.ListField(
        child=serializers.CharField(), write_only=True, required=False
    )
    skill_list = serializers.SerializerMethodField()

    class Meta:
        model = FreelancerProfile
        fields = [
            'id', 'user', 'user_info', 'full_name', 'avatar', 
            'bio', 'cv_url', 'portfolio_url', 'ai_summary_report',
            'experience', 'education', 'first_name', 'last_name',
            'professional_title', 'hourly_rate', 'location', 'skills', 'skill_list',
            'experience_level'
        ]

    def get_skill_list(self, obj):
        try:
            return [fs.skill.name for fs in obj.skills.all()]
        except Exception:
            return []

    def update(self, instance, validated_data):
        # Extract ext_info data if present
        ext_info_data = validated_data.pop('ext_info', {})
        if ext_info_data:
            from .models import ExtFreelancerInfo
            ext_info, created = ExtFreelancerInfo.objects.get_or_create(profile=instance)
            if 'professional_title' in ext_info_data:
                ext_info.professional_title = ext_info_data['professional_title']
            if 'hourly_rate' in ext_info_data:
                ext_info.hourly_rate = ext_info_data['hourly_rate']
            if 'location' in ext_info_data:
                ext_info.location = ext_info_data['location']
            ext_info.save()

        # Extract skills data if present
        skills_data = validated_data.pop('skills', None)
        if skills_data is not None:
            from jobs.models import Skill, FreelancerSkill
            FreelancerSkill.objects.filter(freelancer=instance).delete()
            for skill_name in skills_data:
                # Tránh các list tag rỗng
                if skill_name.strip():
                    skill_obj, _ = Skill.objects.get_or_create(name=skill_name.strip())
                    FreelancerSkill.objects.create(freelancer=instance, skill=skill_obj)

        # Extract user data if present
        user_data = validated_data.pop('user', {})
        if user_data:
            user = instance.user
            if 'first_name' in user_data:
                user.first_name = user_data['first_name']
            if 'last_name' in user_data:
                user.last_name = user_data['last_name']
            user.save()
            
            # Sync full_name automatically
            instance.full_name = f"{user.last_name} {user.first_name}".strip()
            
        return super().update(instance, validated_data)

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