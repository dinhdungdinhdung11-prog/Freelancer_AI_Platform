from rest_framework import serializers
from .models import Skill, Job, JobRequirement, Application, SavedJob
from accounts.serializers import CompanyProfileSerializer, FreelancerProfileSerializer

class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'

class JobRequirementSerializer(serializers.Serializer):
    skill = serializers.CharField()
    weight = serializers.FloatField(default=1.0)

    def to_representation(self, instance):
        return {
            'skill': instance.skill.name,
            'weight': instance.weight
        }

class JobSerializer(serializers.ModelSerializer):
    company = CompanyProfileSerializer(source='client', read_only=True)
    requirements = JobRequirementSerializer(source='jobrequirement_set', many=True, required=False)
    application_count = serializers.IntegerField(read_only=True, default=0)
    matching_score = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            'id', 'client', 'company', 'title', 'description', 
            'budget', 'created_at', 'is_active', 'requirements',
            'project_type', 'deadline', 'duration', 'location', 'category',
            'experience_level', 'application_count', 'matching_score'
        ]
        read_only_fields = ['client']

    def get_matching_score(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return 0
        
        from accounts.models import FreelancerProfile
        from .services import calculate_and_save_matching_score
        
        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            # Chúng ta dùng hàm service đã có để tính toán
            # Lần này chỉ tính (read-only), không tạo đơn ứng tuyển trong DB
            return calculate_and_save_matching_score(profile.id, obj.id, save_application=False)
        except FreelancerProfile.DoesNotExist:
            return 0
        except Exception:
            return 0

    def create(self, validated_data):
        requirements_data = validated_data.pop('jobrequirement_set', [])
        try:
            job = Job.objects.create(**validated_data)
        except Exception as e:
            raise serializers.ValidationError({"detail": f"Database error: {str(e)}"})

        for req_data in requirements_data:
            skill_name = req_data['skill'] 
            weight = req_data.get('weight', 1.0)
            skill_obj, _ = Skill.objects.get_or_create(
                name__iexact=skill_name,
                defaults={'name': skill_name, 'category': 'Technical'}
            )
            JobRequirement.objects.create(job=job, skill=skill_obj, weight=weight)
        return job

    def update(self, instance, validated_data):
        requirements_data = validated_data.pop('jobrequirement_set', None)
        instance = super().update(instance, validated_data)
        if requirements_data is not None:
            instance.jobrequirement_set.all().delete()
            for req_data in requirements_data:
                skill_name = req_data['skill']
                weight = req_data.get('weight', 1.0)
                skill_obj, _ = Skill.objects.get_or_create(
                    name__iexact=skill_name,
                    defaults={'name': skill_name, 'category': 'Technical'}
                )
                JobRequirement.objects.create(job=instance, skill=skill_obj, weight=weight)
        return instance

class ApplicationSerializer(serializers.ModelSerializer):
    # Trả về thông tin đầy đủ của Freelancer để Client xem profile
    freelancer_info = FreelancerProfileSerializer(source='freelancer', read_only=True)

    class Meta:
        model = Application
        fields = [
            'id', 'job', 'freelancer', 'freelancer_info', 
            'matching_score', 'status', 'applied_at'
        ]

class SavedJobSerializer(serializers.ModelSerializer):
    job_details = JobSerializer(source='job', read_only=True)
    class Meta:
        model = SavedJob
        fields = ['id', 'freelancer', 'job', 'saved_at', 'job_details']