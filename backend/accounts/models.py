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
    # Kết quả AI tóm tắt ngắn gọn hiển thị trên profile
    ai_summary_report = models.TextField(null=True, blank=True) 

    def __str__(self):
        return self.full_name

class CompanyProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='company_profile')
    company_name = models.CharField(max_length=255)
    logo = models.ImageField(upload_to='logos/', null=True, blank=True)
    industry = models.CharField(max_length=100)
    website = models.URLField(null=True, blank=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.company_name