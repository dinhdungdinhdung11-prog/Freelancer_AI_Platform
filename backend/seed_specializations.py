import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from jobs.models import Skill

mappings = {
    "Frontend Development": ["React", "Vue", "Angular", "HTML", "CSS", "Tailwind CSS", "JavaScript", "TypeScript", "Next.js"],
    "Backend Development": ["Django", "Python", "Node.js", "Express", "PostgreSQL", "MongoDB", "MySQL", "PHP", "Laravel", "Ruby", "Rails", "Java", "Spring Boot"],
    "Fullstack": ["MERN", "MEAN", "Next.js", "Fullstack"],
    "Mobile (iOS/Android)": ["Flutter", "React Native", "Swift", "Kotlin", "iOS", "Android", "Xamarin", "Dart"],
    "DevOps / Cloud": ["Docker", "Kubernetes", "AWS", "Azure", "GCP", "CI/CD", "Terraform", "Jenkins"],
    "Data / AI / Machine Learning": ["TensorFlow", "PyTorch", "Scikit-Learn", "Numpy", "Pandas", "SQL", "Big Data", "Machine Learning", "AI"],
    "UI/UX Design": ["Figma", "Adobe XD", "Sketch", "UI Design", "UX Design", "User Interface", "User Experience"]
}

for specialization, skills in mappings.items():
    for skill_name in skills:
        skill, created = Skill.objects.get_or_create(
            name__iexact=skill_name,
            defaults={'name': skill_name, 'category': 'Technical', 'specialization': specialization}
        )
        if not created:
            skill.specialization = specialization
            skill.save()
        print(f"Mapped {skill_name} -> {specialization}")

print("Seeding complete!")
