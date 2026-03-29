from jobs.models import Job, Application
from accounts.models import FreelancerProfile

def calculate_and_save_matching_score(freelancer_id, job_id):
    """
    Tính toán Matching Score và lưu vào Application.
    Trở về điểm số dạng Float (VD: 85.5)
    """
    MAX_SKILL_LEVEL = 5.0

    # Lấy Job kèm theo tất cả Requirement và Skill
    job = Job.objects.prefetch_related('jobrequirement_set__skill').get(id=job_id)
    
    # Lấy Freelancer kèm theo tất cả Skill đã có
    freelancer = FreelancerProfile.objects.prefetch_related('skills__skill').get(id=freelancer_id)
    
    job_requirements = job.jobrequirement_set.all()
    
    if not job_requirements:
        return 0.0  # Job không yêu cầu kỹ năng nào

    # Tạo một Dictionary để tra cứu kỹ năng của Freelancer với độ phức tạp O(1)
    # Cấu trúc: { skill_id: level }
    freelancer_skills_dict = {
        fs.skill.id: fs.level for fs in freelancer.skills.all()
    }

    total_max_score = 0.0
    total_freelancer_score = 0.0

    # Bắt đầu tính toán dựa trên yêu cầu của Job
    for req in job_requirements:
        # Điểm trần của kỹ năng này
        max_score_for_this_skill = req.weight * MAX_SKILL_LEVEL
        total_max_score += max_score_for_this_skill

        # Điểm thực tế Freelancer đạt được
        # Nếu dict không có skill_id này (ứng viên thiếu kỹ năng), mặc định level = 0
        freelancer_level = freelancer_skills_dict.get(req.skill.id, 0)
        freelancer_score = req.weight * freelancer_level
        total_freelancer_score += freelancer_score

    # Tính phần trăm
    if total_max_score == 0:
        matching_percentage = 0.0
    else:
        matching_percentage = (total_freelancer_score / total_max_score) * 100

    # Làm tròn 2 chữ số thập phân
    final_score = round(matching_percentage, 2)

    # Lưu/Cập nhật vào bảng Application
    # Dùng update_or_create để phòng trường hợp ứng viên đã apply rồi và hệ thống tính lại điểm
    Application.objects.update_or_create(
        job=job,
        freelancer=freelancer,
        defaults={'matching_score': final_score}
    )

    return final_score