import os
import django
import requests

# We need the user's token, but we can also just use the Django test client to bypass token if we set up django.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIClient
from accounts.models import User, FreelancerProfile

user = User.objects.filter(role="FREELANCER").first()
profile = user.freelancer_profile

client = APIClient()
client.force_authenticate(user=user)

payload = {
  "first_name": "Test",
  "last_name": "User",
  "email": "test@example.com",
  "bio": "test bio",
  "portfolio_url": "",
  "work_experiences": [
    {
      "company": "Company",
      "position": "Dev",
      "duration": "2021 - Present",
      "description": "Did things"
    }
  ],
  "educations": [
    {
      "school": "School",
      "degree": "BS",
      "duration": "2017 - 2021",
      "description": "Learned things"
    }
  ],
  "professional_title": "Title",
  "hourly_rate": "10",
  "location": "Earth",
  "skills": ["React"],
  "experience_level": "Junior"
}

response = client.put(f'/api/freelancers/{profile.id}/', payload, format='json')
print("STATUS:", response.status_code)
if response.status_code == 500:
    print(response.content.decode('utf-8')[:2000]) # Print first 2000 chars of the traceback

