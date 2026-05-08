from .models import Application

def calculate_and_save_matching_score(job, freelancer, save_application=True):
    """
    Calculates matching score based on skills and optionally saves/updates application.
    """
    job_skills = set(job.required_skills.all().values_list('name', flat=True))
    # Sửa lỗi FieldError: 'skills' là FreelancerSkill, cần dùng 'skill__name' để lấy tên từ bảng Skill
    freelancer_skills = set(freelancer.skills.all().values_list('skill__name', flat=True))
    
    if not job_skills:
        score = 100.0
    else:
        matches = job_skills.intersection(freelancer_skills)
        score = (len(matches) / len(job_skills)) * 100
    
    if save_application:
        # Save or update application with score
        application, created = Application.objects.update_or_create(
            job=job,
            freelancer=freelancer,
            defaults={'matching_score': score}
        )
    
    return round(score, 2)
