import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from accounts.models import FreelancerProfile
from jobs.models import Application

profiles = FreelancerProfile.objects.all()
updated_count = 0
for p in profiles:
    if p.experience_level == 'Junior' and not p.skills.exists():
        p.experience_level = 'Chưa có kinh nghiệm'
        p.save()
        updated_count += 1
        
        # Reset the application matching scores to 0 for these profiles
        Application.objects.filter(freelancer=p).update(matching_score=0)

print(f"Updated {updated_count} empty profiles to 'Chưa có kinh nghiệm' and reset their application scores.")
