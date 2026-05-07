from django.db import models

# Class định nghĩa dữ liệu (Model/Entity) cho AIAnalysis
class AIAnalysis(models.Model):
    freelancer = models.OneToOneField('accounts.FreelancerProfile', on_delete=models.CASCADE, related_name='ai_analysis')
    # Lưu Skill Gap, Learning Path dưới dạng JSON
    skill_gap_data = models.JSONField(null=True, blank=True)
    personalized_learning_path = models.JSONField(null=True, blank=True)
    last_analyzed = models.DateTimeField(auto_now=True)

    # Hàm trả về chuỗi đại diện cho object
    def __str__(self):
        return f"AI Analysis for {self.freelancer.full_name}"