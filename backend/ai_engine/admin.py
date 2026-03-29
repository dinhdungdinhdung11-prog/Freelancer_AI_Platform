from django.contrib import admin
from .models import AIAnalysis

# Hiển thị lịch sử phân tích của AI
@admin.register(AIAnalysis)
class AIAnalysisAdmin(admin.ModelAdmin):
    list_display = ('freelancer', 'last_analyzed')
    search_fields = ('freelancer__full_name',)