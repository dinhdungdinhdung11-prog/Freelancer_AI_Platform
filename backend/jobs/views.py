from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Job, Skill, Application, SavedJob
from .serializers import JobSerializer, SkillSerializer, ApplicationSerializer, SavedJobSerializer
from accounts.models import FreelancerProfile
from .services import calculate_and_save_matching_score

class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.all().order_by('-created_at')
    serializer_serializer = JobSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        return JobSerializer

    @action(detail=True, methods=['post'])
    def calculate_match(self, request, pk=None):
        job = self.get_object()
        freelancer_id = request.data.get('freelancer_id')
        
        try:
            freelancer = FreelancerProfile.objects.get(id=freelancer_id)
            score = calculate_and_save_matching_score(job, freelancer)
            return Response({'matching_score': score}, status=status.HTTP_200_OK)
        except FreelancerProfile.DoesNotExist:
            return Response({'error': 'Freelancer not found'}, status=status.HTTP_404_NOT_FOUND)

class SkillViewSet(viewsets.ModelViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer

class ApplicationViewSet(viewsets.ModelViewSet):
    queryset = Application.objects.all()
    serializer_class = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = Application.objects.all()
        freelancer_id = self.request.query_params.get('freelancer_id')
        if freelancer_id:
            queryset = queryset.filter(freelancer_id=freelancer_id)
        return queryset

class SavedJobViewSet(viewsets.ModelViewSet):
    queryset = SavedJob.objects.all()
    serializer_class = SavedJobSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = SavedJob.objects.all()
        freelancer_id = self.request.query_params.get('freelancer_id')
        if freelancer_id:
            queryset = queryset.filter(freelancer_id=freelancer_id)
        return queryset
