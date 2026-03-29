from django.contrib import admin
from .models import Skill, FreelancerSkill, Job, JobRequirement, Application

@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ('name', 'category')
    list_filter = ('category',)
    search_fields = ('name',)

@admin.register(FreelancerSkill)
class FreelancerSkillAdmin(admin.ModelAdmin):
    list_display = ('freelancer', 'skill', 'level', 'is_ai_extracted')
    list_filter = ('is_ai_extracted', 'level')

# Cho phép thêm nhanh Kỹ năng yêu cầu ngay trong form tạo Công việc
class JobRequirementInline(admin.TabularInline):
    model = JobRequirement
    extra = 1

@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ('title', 'client', 'budget', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('title', 'client__company_name')
    inlines = [JobRequirementInline] # Nhúng form con vào đây

@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ('job', 'freelancer', 'status', 'matching_score', 'applied_at')
    list_filter = ('status',)
    search_fields = ('job__title', 'freelancer__full_name')