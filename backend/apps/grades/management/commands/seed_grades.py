import random
from datetime import date
from decimal import Decimal
from django.core.management.base import BaseCommand
from apps.students.models import Level, Student
from apps.grades.models import Subject, AcademicYear, Grade


SUBJECTS = [
    {"name": "اللغة العربية", "name_fr": "Langue Arabe", "coefficient": 3, "order": 1},
    {"name": "التربية الإسلامية", "name_fr": "Éducation Islamique", "coefficient": 2, "order": 2},
    {"name": "الرياضيات", "name_fr": "Mathématiques", "coefficient": 3, "order": 3},
    {"name": "التربية العلمية", "name_fr": "Sciences", "coefficient": 2, "order": 4},
    {"name": "التربية التشكيلية", "name_fr": "Arts Plastiques", "coefficient": 1, "order": 5},
    {"name": "التربية البدنية", "name_fr": "Éducation Physique", "coefficient": 1, "order": 6},
    {"name": "اللغة الفرنسية", "name_fr": "Langue Française", "coefficient": 2, "order": 7},
]


class Command(BaseCommand):
    help = "Seed academic year, subjects for all levels, and sample grades"

    def handle(self, *args, **options):
        year, created = AcademicYear.objects.get_or_create(
            name="2025-2026",
            defaults={
                "is_current": True,
                "start_date": date(2025, 9, 1),
                "end_date": date(2026, 6, 30),
            },
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"Created academic year: {year.name}"))
        else:
            self.stdout.write(f"Academic year already exists: {year.name}")

        levels = Level.objects.all().order_by("order")
        subj_count = 0
        for level in levels:
            for s in SUBJECTS:
                _, was_created = Subject.objects.get_or_create(
                    name=s["name"],
                    level=level,
                    defaults={
                        "name_fr": s["name_fr"],
                        "coefficient": s["coefficient"],
                        "order": s["order"],
                    },
                )
                if was_created:
                    subj_count += 1
        self.stdout.write(self.style.SUCCESS(f"Created {subj_count} subjects across {levels.count()} levels"))

        students = Student.objects.filter(is_active=True)
        grade_count = 0
        for student in students:
            if not student.level:
                continue
            subjects = Subject.objects.filter(level=student.level, is_active=True)
            for subj in subjects:
                for tri in [1, 2, 3]:
                    score = Decimal(str(random.randint(800, 1900) / 100)).quantize(Decimal("0.01"))
                    _, was_created = Grade.objects.get_or_create(
                        student=student,
                        subject=subj,
                        academic_year=year,
                        trimester=tri,
                        defaults={"score": score},
                    )
                    if was_created:
                        grade_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {grade_count} grades for {students.count()} students"
            )
        )
