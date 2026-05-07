from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count
from .models import Skill, Job, Application, SavedJob
from .serializers import SkillSerializer, JobSerializer, ApplicationSerializer, SavedJobSerializer

# Import hàm dịch vụ từ file services.py cùng thư mục
from .services import calculate_and_save_matching_score
from accounts.permissions import IsOwnerOrReadOnly

# Class xử lý API (View) cho SkillViewSet
class SkillViewSet(viewsets.ModelViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

# Class xử lý API (View) cho JobViewSet
class JobViewSet(viewsets.ModelViewSet):
    # Sử dụng select_related/prefetch_related và annotate để tránh N+1 Query
    queryset = Job.objects.select_related('client__user').prefetch_related('jobrequirement_set__skill').annotate(
        application_count=Count('applications')
    ).order_by('-created_at')
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    # Hàm thực hiện lưu đối tượng mới vào database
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
    # Hàm thực hiện calculate match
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
            # KIỂM TRA BẢO MẬT (IDOR): Chỉ chủ sở hữu profile mới được tính điểm cho chính mình
            from accounts.models import FreelancerProfile
            try:
                profile = FreelancerProfile.objects.get(id=freelancer_id)
                if profile.user != request.user:
                    return Response({"error": "Bạn không có quyền thực hiện hành động này cho hồ sơ người khác."}, status=status.HTTP_403_FORBIDDEN)
            except FreelancerProfile.DoesNotExist:
                return Response({"error": "Không tìm thấy hồ sơ Freelancer này."}, status=status.HTTP_404_NOT_FOUND)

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

# Class xử lý API (View) cho ApplicationViewSet
class ApplicationViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ApplicationSerializer

    # Hàm lấy danh sách đối tượng từ database
    def get_queryset(self):
        user = self.request.user
        
        # Nếu là Admin/Staff -> Xem toàn bộ
        if user.is_staff or getattr(user, 'role', None) == 'ADMIN':
            return Application.objects.select_related('job', 'freelancer__user').all().order_by('-applied_at')
            
        # Nếu là Freelancer -> Chỉ xem đơn mình đã nộp
        if getattr(user, 'role', None) == 'FREELANCER':
            return Application.objects.select_related('job', 'freelancer__user', 'job__client').filter(
                freelancer__user=user
            ).order_by('-applied_at')
            
        # Nếu là Client -> Chỉ xem các đơn ứng tuyển vào Job của mình
        if getattr(user, 'role', None) == 'CLIENT':
            return Application.objects.select_related('job', 'freelancer__user').filter(
                job__client__user=user
            ).order_by('-matching_score')
            
        return Application.objects.none()

    @action(detail=True, methods=['post'])
    # Hàm thực hiện update status
    def update_status(self, request, pk=None):
        application = self.get_object()
        
        # KIỂM TRA BẢO MẬT: Chỉ Client đăng tin này mới có quyền duyệt đơn
        if application.job.client.user != request.user:
            return Response({"error": "Bạn không có quyền cập nhật trạng thái đơn ứng tuyển này."}, status=status.HTTP_403_FORBIDDEN)
            
        new_status = request.data.get('status')
        if new_status not in ['Accepted', 'Rejected', 'Pending']:
            return Response({"error": "Trạng thái không hợp lệ"}, status=status.HTTP_400_BAD_REQUEST)
        
        application.status = new_status
        application.save()

        # TẠO THÔNG BÁO CHO FREELANCER
        from notifications.models import Notification
        try:
            status_vn = {
                'Accepted': 'Được chấp nhận',
                'Rejected': 'Bị từ chối',
                'Pending': 'Đang chờ duyệt'
            }.get(new_status, new_status)
            
            Notification.objects.create(
                user=application.freelancer.user,
                notification_type='application',
                title=f"Cập nhật trạng thái ứng tuyển",
                message=f"Đơn ứng tuyển của bạn cho công việc '{application.job.title}' đã chuyển sang: {status_vn}"
            )
        except Exception as e:
            print(f"Lỗi tạo thông báo: {e}")
        
        return Response({
            "message": f"Cập nhật trạng thái thành công: {new_status}",
            "status": new_status
        }, status=status.HTTP_200_OK)

# Class xử lý API (View) cho SavedJobViewSet
class SavedJobViewSet(viewsets.ModelViewSet):
    queryset = SavedJob.objects.all()
    serializer_class = SavedJobSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]

    # Hàm lấy danh sách đối tượng từ database
    def get_queryset(self):
        # Chỉ cho phép xem job của chính mình
        from accounts.models import FreelancerProfile
        try:
            profile = FreelancerProfile.objects.get(user=self.request.user)
            return self.queryset.filter(freelancer=profile)
        except FreelancerProfile.DoesNotExist:
            return self.queryset.none()