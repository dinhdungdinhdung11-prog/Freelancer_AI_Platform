from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Notification
from jobs.models import Job, Application 
from accounts.models import CompanyProfile

# 1. THÔNG BÁO KHI CÓ NGƯỜI ỨNG TUYỂN
@receiver(post_save, sender=Application)
def notify_new_application(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            # SỬA Ở ĐÂY: Thêm .user vào sau instance.job.client
            user=instance.job.client.user, 
            message=f"Ứng viên {instance.freelancer.user.username} vừa ứng tuyển vào công việc '{instance.job.title}'."
        )

# 2. THÔNG BÁO KHI CLIENT ĐĂNG TIN MỚI THÀNH CÔNG
@receiver(post_save, sender=Job)
def notify_new_job_posted(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            # SỬA Ở ĐÂY: Thêm .user vào sau instance.client
            user=instance.client.user, 
            message=f"Tin tuyển dụng '{instance.title}' của bạn đã được đăng thành công. Hệ thống đang quét AI để tìm ứng viên!"
        )

# 3. THÔNG BÁO KHI CẬP NHẬT HỒ SƠ CÔNG TY (Không phải tạo mới)
@receiver(post_save, sender=CompanyProfile)
def notify_profile_update(sender, instance, created, **kwargs):
    if not created: 
        Notification.objects.create(
            user=instance.user, # Cái này đã chuẩn rồi, vì instance là CompanyProfile
            message="Hồ sơ doanh nghiệp của bạn đã được cập nhật thành công."
        )