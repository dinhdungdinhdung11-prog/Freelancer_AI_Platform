from rest_framework import viewsets
from .models import AIAnalysis
from .serializers import AIAnalysisSerializer

class AIAnalysisViewSet(viewsets.ModelViewSet):
    queryset = AIAnalysis.objects.all()
    serializer_class = AIAnalysisSerializer