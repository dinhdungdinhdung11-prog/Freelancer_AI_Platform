from jobs.models import Job, Application
from accounts.models import FreelancerProfile

# Hàm lấy dữ liệu level value
def get_level_value(level_str):
    """Ánh xạ chuỗi cấp độ sang giá trị số để so sánh."""
    levels = {
        'intern': 1,
        'fresher': 2,
        'junior': 3,
        'senior': 4,
        'leader': 5,
        'manager': 6
    }
    return levels.get(level_str.lower(), 2) # Mặc định là Fresher nếu không khớp

# Hàm thực hiện calculate and save matching score
def calculate_and_save_matching_score(freelancer_id, job_id, save_application=True):
    """
    Tính toán Matching Score theo hệ trọng số:
    1. Kỹ năng (70%): (Tổng trọng số khớp / Tổng trọng số JD) * 70
    2. Kinh nghiệm (30%): Khớp/Vượt = 30đ, Kém 1 bậc = 15đ, Kém >= 2 bậc = 0đ
    """
    # 1. Lấy dữ liệu
    job = Job.objects.prefetch_related('jobrequirement_set__skill').get(id=job_id)
    freelancer = FreelancerProfile.objects.prefetch_related('skills__skill').get(id=freelancer_id)
    
    job_requirements = job.jobrequirement_set.all()
    
    # --- PHẦN 1: TÍNH ĐIỂM KỸ NĂNG (70%) ---
    if not job_requirements:
        skill_score = 70.0 # Nếu job ko yêu cầu kĩ năng nào, mặc định đạt phần này
    else:
        # Tra cứu kĩ năng freelancer có
        # Lưu ý: Ở hệ thống này, ta coi freelancer có kĩ năng là đạt, 
        # tạm thời ko dùng level 1-5 của freelancer vào trọng số trừ khi yêu cầu thêm.
        freelancer_skill_names = {fs.skill.name.lower() for fs in freelancer.skills.all()}
        
        total_jd_weight = 0
        total_matched_weight = 0
        
        for req in job_requirements:
            weight = getattr(req, 'weight', 2.0)
            if weight < 1: weight = 1.0
            
            total_jd_weight += weight
            skill_name = req.skill.name.lower()
            
            # Sử dụng so khớp nới lỏng (loose matching) giống Frontend
            # Nếu kỹ năng Freelancer chứa tên kỹ năng Job hoặc ngược lại
            is_matched = any(
                (skill_name in fs_name) or (fs_name in skill_name)
                for fs_name in freelancer_skill_names
            )
            
            if is_matched:
                total_matched_weight += weight
        
        skill_score = (total_matched_weight / total_jd_weight) * 70.0

    # --- PHẦN 2: TÍNH ĐIỂM KINH NGHIỆM (30%) ---
    # Giả định job.experience_level và freelancer.experience_level lưu chuỗi 'Junior', 'Senior'...
    # Lưu ý: job.experience_level có thể là chuỗi phân tách bởi dấu phẩy, ta lấy mức thấp nhất yêu cầu
    jd_levels = [lvl.strip() for lvl in (job.experience_level or 'Junior').split(',')]
    jd_min_lvl_val = min([get_level_value(l) for l in jd_levels])
    
    fl_lvl_val = get_level_value(freelancer.experience_level or 'Intern')
    
    level_diff = jd_min_lvl_val - fl_lvl_val
    
    if level_diff <= 0:
        exp_score = 30.0 # Đạt hoặc vượt
    elif level_diff == 1:
        exp_score = 15.0 # Thấp hơn 1 bậc
    else:
        exp_score = 0.0 # Thấp hơn 2 bậc trở lên

    # --- TỔNG HỢP ---
    final_score = round(skill_score + exp_score, 0) # Làm tròn số nguyên như yêu cầu (65, 66, 62)
    if final_score > 100: final_score = 100
    
    # Lưu kết quả nếu được yêu cầu
    if save_application:
        # Tìm đơn ứng tuyển hiện tại mà chưa bị từ chối
        existing_app = Application.objects.filter(
            job=job, 
            freelancer=freelancer
        ).exclude(status__iexact='Rejected').first()

        if existing_app:
            # Nếu có đơn đang chờ hoặc đã được nhận, chỉ cập nhật điểm
            existing_app.matching_score = final_score
            existing_app.save()
        else:
            # Nếu chưa có đơn nào hoặc đơn cũ đã bị từ chối, tạo đơn mới hoàn toàn
            Application.objects.create(
                job=job,
                freelancer=freelancer,
                matching_score=final_score,
                status='Pending' # Đảm bảo đơn mới luôn là Pending
            )

    return final_score