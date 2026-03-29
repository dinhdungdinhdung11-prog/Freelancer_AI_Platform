from rest_framework import serializers
from .models import AIAnalysis

class AIAnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIAnalysis
        fields = ['id', 'freelancer', 'skill_gap_data', 'personalized_learning_path', 'last_analyzed']
        read_only_fields = ['last_analyzed']