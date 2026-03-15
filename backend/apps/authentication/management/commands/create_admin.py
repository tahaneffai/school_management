from django.core.management.base import BaseCommand
from apps.authentication.models import CustomUser


class Command(BaseCommand):
    help = "Créer l'utilisateur admin par défaut (admin / Admin@1234)"

    def handle(self, *args, **options):
        if CustomUser.objects.filter(username="admin").exists():
            self.stdout.write(self.style.WARNING(
                "L'utilisateur admin existe déjà | المستخدم admin موجود بالفعل"
            ))
            return

        CustomUser.objects.create_superuser(
            username="admin",
            email="admin@school.local",
            password="Admin@1234",
            role=CustomUser.Role.ADMIN,
            first_name="Administrateur",
            last_name="Système",
        )
        self.stdout.write(self.style.SUCCESS(
            "Utilisateur admin créé avec succès | تم إنشاء المستخدم admin بنجاح"
        ))
