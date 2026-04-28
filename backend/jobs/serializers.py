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
    # Dùng CharField để nhận text tên kỹ năng từ frontend gửi lên
    skill = serializers.CharField()

    class Meta:
        model = JobRequirement
        fields = ['skill', 'weight']

class JobSerializer(serializers.ModelSerializer):
    company = CompanyProfileSerializer(source='client', read_only=True)
    
    # Required=False để phòng trường hợp Job không có kỹ năng nào
    requirements = JobRequirementSerializer(source='jobrequirement_set', many=True, required=False)
    application_count = serializers.IntegerField(source='applications.count', read_only=True)

    class Meta:
        model = Job
        fields = [
            'id', 'client', 'company', 'title', 'description', 
            'budget', 'created_at', 'is_active', 'requirements',
            'project_type', 'deadline', 'duration', 'location', 'category',
            'experience_level', 'application_count'
        ]
        read_only_fields = ['client']

    def create(self, validated_data):
        # Tách mảng requirements ra khỏi dữ liệu
        requirements_data = validated_data.pop('jobrequirement_set', [])
        
        # Tạo Job (client sẽ được truyền từ perform_create của ViewSet)
        job = Job.objects.create(**validated_data)

        # Xử lý Kỹ năng
        for req_data in requirements_data:
            skill_name = req_data['skill'] # skill_name là string trực tiếp
            weight = req_data.get('weight', 1.0)
            
            # Tìm hoặc tạo mới Skill nếu chưa có trong hệ thống
            skill_obj, _ = Skill.objects.get_or_create(
                name__iexact=skill_name,
                defaults={'name': skill_name, 'category': 'Technical'}
            )
            
            JobRequirement.objects.create(job=job, skill=skill_obj, weight=weight)

        return job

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
                skill_name = req_data['skill']
                weight = req_data.get('weight', 1.0)
                
                skill_obj, _ = Skill.objects.get_or_create(
                    name__iexact=skill_name,
                    defaults={'name': skill_name, 'category': 'Technical'}
                )
                
                JobRequirement.objects.create(
                    job=instance,
                    skill=skill_obj,
                    weight=weight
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