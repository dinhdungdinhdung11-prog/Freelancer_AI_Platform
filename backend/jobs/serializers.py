from rest_framework import serializers
from .models import Skill, FreelancerSkill, Job, JobRequirement, Application
from accounts.serializers import FreelancerProfileSerializer, CompanyProfileSerializer

class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'

class FreelancerSkillSerializer(serializers.ModelSerializer):
    skill_name = serializers.ReadOnlyField(source='skill.name')
    category = serializers.ReadOnlyField(source='skill.category')

    class Meta:
        model = FreelancerSkill
        fields = ['id', 'freelancer', 'skill', 'skill_name', 'category', 'level', 'is_ai_extracted']

class JobRequirementSerializer(serializers.ModelSerializer):
    skill = serializers.SlugRelatedField(
        slug_field='name',
        queryset=Skill.objects.all()
    )

    class Meta:
        model = JobRequirement
        fields = ['skill', 'weight']

class JobSerializer(serializers.ModelSerializer):
    company = CompanyProfileSerializer(source='client', read_only=True)
    
    # Required=False để phòng trường hợp Job không có kỹ năng nào
    requirements = JobRequirementSerializer(source='jobrequirement_set', many=True, required=False)

    class Meta:
        model = Job
        fields = [
            'id', 'client', 'company', 'title', 'description', 
            'budget', 'created_at', 'is_active', 'requirements'
        ]

    def update(self, instance, validated_data):
        # Tách mảng requirements ra khỏi dữ liệu gửi lên
        requirements_data = validated_data.pop('jobrequirement_set', None)
        
        # Cập nhật các trường cơ bản (title, description, budget, is_active)
        instance = super().update(instance, validated_data)

        # Xử lý cập nhật Kỹ năng
        if requirements_data is not None:
            # Xóa sạch các yêu cầu cũ của Job này
            instance.jobrequirement_set.all().delete()
            
            # Tạo lại danh sách yêu cầu mới
            for req_data in requirements_data:
                JobRequirement.objects.create(
                    job=instance,
                    skill=req_data['skill'],
                    weight=req_data.get('weight', 1.0)
                )

        return instance

class ApplicationSerializer(serializers.ModelSerializer):
    # Trả về thông tin cơ bản của freelancer và job để Client duyệt đơn
    freelancer_info = FreelancerProfileSerializer(source='freelancer', read_only=True)
    job_title = serializers.ReadOnlyField(source='job.title')

    class Meta:
        model = Application
        fields = [
            'id', 'job', 'job_title', 'freelancer', 'freelancer_info', 
            'applied_at', 'status', 'matching_score'
        ]
        read_only_fields = ['matching_score', 'applied_at']