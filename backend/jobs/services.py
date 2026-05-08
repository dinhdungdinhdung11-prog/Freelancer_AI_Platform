from .models import Application

def calculate_and_save_matching_score(job, freelancer, save_application=True):
    """
    Calculates matching score based on skills and optionally saves/updates application.
    """
    # Skill model has 'name', so this is correct for ManyToMany through JobRequirement
    job_skills = set(job.required_skills.all().values_list('name', flat=True))
    
    # FreelancerSkill model has 'skill' (FK), so we must use 'skill__name'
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