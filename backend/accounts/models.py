from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    class Role(models.TextChoices):
        FREELANCER = "FREELANCER", "Freelancer"
        CLIENT = "CLIENT", "Client"
        ADMIN = "ADMIN", "Admin"

    role = models.CharField(
        max_length=20, 
        choices=Role.choices, 
        default=Role.FREELANCER
    )

    def __str__(self):
        return f"{self.username} ({self.role})"

class FreelancerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='freelancer_profile')
    full_name = models.CharField(max_length=255)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    bio = models.TextField(blank=True)
    cv_url = models.FileField(upload_to='cvs/')
    portfolio_url = models.URLField(null=True, blank=True)
    ai_score = models.IntegerField(default=0) 
    ai_summary_report = models.TextField(null=True, blank=True) 
    experience = models.JSONField(default=list, blank=True)
    education = models.JSONField(default=list, blank=True)
    experience_level = models.CharField(max_length=50, default='Junior', blank=True, null=True)

    def __str__(self):
        return self.full_name

class Industry(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name

class ExtFreelancerInfo(models.Model):
    # Prefix EXT_ để nhận diện đây là bảng phụ, độc lập
    profile = models.OneToOneField(FreelancerProfile, on_delete=models.CASCADE, related_name='ext_info')
    professional_title = models.CharField(max_length=255, blank=True, null=True)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    location = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'ext_freelancer_info'

    def __str__(self):
        return f"Ext info for {self.profile.full_name}"

class CompanyProfile(models.Model):
    # Lựa chọn cho Quy mô công ty
    class CompanySize(models.TextChoices):
        SIZE_1_10 = "1-10", "1-10 nhân viên"
        SIZE_11_50 = "11-50", "11-50 nhân viên"
        SIZE_51_200 = "51-200", "51-200 nhân viên"
        SIZE_201_PLUS = "201+", "201+ nhân viên"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='company_profile')
    company_name = models.CharField(max_length=255)
    logo = models.ImageField(upload_to='logos/', null=True, blank=True)
    industries = models.ManyToManyField(Industry, blank=True, related_name='companies')
    website = models.URLField(null=True, blank=True)
    description = models.TextField(blank=True)
    slogan = models.CharField(max_length=500, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.CharField(max_length=500, blank=True, null=True)
    founded_year = models.PositiveIntegerField(null=True, blank=True)
    size = models.CharField(
        max_length=20, 
        choices=CompanySize.choices, 
        default=CompanySize.SIZE_11_50
    )
    facebook = models.CharField(max_length=255, blank=True, null=True)
    linkedin = models.CharField(max_length=255, blank=True, null=True)
    twitter = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return self.company_name