from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Skill, Job, Application, SavedJob
from .serializers import SkillSerializer, JobSerializer, ApplicationSerializer, SavedJobSerializer

# Import hàm dịch vụ từ file services.py cùng thư mục
from .services import calculate_and_save_matching_score

class SkillViewSet(viewsets.ModelViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.all().order_by('-created_at')
    serializer_class = JobSerializer

    def perform_create(self, serializer):
        from accounts.models import CompanyProfile
        from rest_framework.exceptions import ValidationError
        try:
            company = CompanyProfile.objects.get(user=self.request.user)
            serializer.save(client=company)
        except CompanyProfile.DoesNotExist:
            raise ValidationError({"detail": "Employer profile not found. Please update company profile."})
        except Exception as e:
            raise e

    # Kích hoạt API: POST /api/jobs/{id}/calculate_match/
    @action(detail=True, methods=['post'])
    def calculate_match(self, request, pk=None):
        job = self.get_object() # Lấy Job dựa vào ID trên URL
        
        # Lấy ID của ứng viên từ Body gửi lên
        freelancer_id = request.data.get('freelancer_id')
        
        if not freelancer_id:
            return Response(
                {"error": "Vui lòng truyền freelancer_id vào body JSON"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        try:
            # Chạy thuật toán chấm điểm
            score = calculate_and_save_matching_score(freelancer_id, job.id)
            
            return Response({
                "job_id": job.id,
                "job_title": job.title,
                "freelancer_id": freelancer_id,
                "matching_score": score,
                "message": "Tính toán Matching Score và tạo Đơn ứng tuyển thành công!"
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ApplicationViewSet(viewsets.ModelViewSet):
    queryset = Application.objects.all().order_by('-matching_score')
    serializer_class = ApplicationSerializer

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        application = self.get_object()
        new_status = request.data.get('status')
        
        if new_status not in ['Accepted', 'Rejected', 'Pending']:
            return Response({"error": "Trạng thái không hợp lệ"}, status=status.HTTP_400_BAD_REQUEST)
        
        application.status = new_status
        application.save()
        
        return Response({
            "message": f"Cập nhật trạng thái thành công: {new_status}",
            "status": new_status
        }, status=status.HTTP_200_OK)

class SavedJobViewSet(viewsets.ModelViewSet):
    queryset = SavedJob.objects.all()
    serializer_class = SavedJobSerializer

    def get_queryset(self):
        freelancer_id = self.request.query_params.get('freelancer_id')
        if freelancer_id:
            return self.queryset.filter(freelancer_id=freelancer_id)
        return self.queryset