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
    skill_name = serializers.ReadOnlyField(source='skill.name')

    class Meta:
        model = JobRequirement
        fields = ['id', 'skill', 'skill_name', 'weight']

class JobSerializer(serializers.ModelSerializer):
    company = CompanyProfileSerializer(source='client', read_only=True)
    # Lồng requirement vào Job để React hiển thị dễ dàng
    requirements = JobRequirementSerializer(source='jobrequirement_set', many=True, read_only=True)

    class Meta:
        model = Job
        fields = [
            'id', 'client', 'company', 'title', 'description', 
            'budget', 'created_at', 'is_active', 'requirements'
        ]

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