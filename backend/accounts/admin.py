from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, FreelancerProfile, CompanyProfile, Industry

# Đăng ký Custom User
@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_superuser')
    # Thêm trường 'role' vào giao diện chỉnh sửa chi tiết
    fieldsets = UserAdmin.fieldsets + (
        ('Phân quyền Role', {'fields': ('role',)}),
    )

@admin.register(Industry)
class IndustryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(FreelancerProfile)
class FreelancerProfileAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'user', 'cv_url')
    search_fields = ('full_name', 'user__username', 'user__email')

@admin.register(CompanyProfile)
class CompanyProfileAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'user', 'display_industries')
    search_fields = ('company_name',)
    def display_industries(self, obj):
        return ", ".join([i.name for i in obj.industries.all()])
    display_industries.short_description = 'Industries'
    filter_horizontal = ('industries',)