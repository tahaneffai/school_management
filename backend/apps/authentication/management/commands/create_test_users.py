from django.core.management.base import BaseCommand
from apps.authentication.models import CustomUser
from apps.students.models import Class


class Command(BaseCommand):
    help = "إنشاء مستخدمي الاختبار (أستاذ وكاتب)"

    def handle(self, *args, **options):
        teacher, created = CustomUser.objects.get_or_create(
            username="teacher1",
            defaults={
                "role": CustomUser.Role.TEACHER,
                "first_name": "أستاذ",
                "last_name": "التجريبي",
                "email": "teacher1@school.local",
            },
        )
        if created:
            teacher.set_password("Teacher@1234")
            teacher.save()
            self.stdout.write(self.style.SUCCESS("[OK] Created teacher1"))
        else:
            self.stdout.write(self.style.WARNING("[SKIP] teacher1 already exists"))

        try:
            first_class = Class.objects.order_by("id").first()
            if first_class:
                first_class.teacher = teacher
                first_class.save()
                self.stdout.write(
                    self.style.SUCCESS(f"[OK] Assigned teacher1 to class id={first_class.id}")
                )
        except Exception as e:
            self.stdout.write(self.style.WARNING(f"Warning: {e}"))

        secretary, created = CustomUser.objects.get_or_create(
            username="secretary1",
            defaults={
                "role": CustomUser.Role.SECRETARY,
                "first_name": "أمانة",
                "last_name": "المدرسة",
                "email": "secretary1@school.local",
            },
        )
        if created:
            secretary.set_password("Secretary@1234")
            secretary.save()
            self.stdout.write(self.style.SUCCESS("[OK] Created secretary1"))
        else:
            self.stdout.write(self.style.WARNING("[SKIP] secretary1 already exists"))

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("=== Test Credentials ==="))
        self.stdout.write("  Teacher:   teacher1   / Teacher@1234")
        self.stdout.write("  Secretary: secretary1  / Secretary@1234")
