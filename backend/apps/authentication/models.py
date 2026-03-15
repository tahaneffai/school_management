from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "admin", "Administrateur | مدير"
        TEACHER = "teacher", "Enseignant | أستاذ"
        SECRETARY = "secretary", "Secrétaire | كاتب"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.ADMIN,
        verbose_name="Rôle | الدور",
    )
    phone = models.CharField(
        max_length=20,
        blank=True,
        default="",
        verbose_name="Téléphone | الهاتف",
    )

    class Meta:
        verbose_name = "Utilisateur | مستخدم"
        verbose_name_plural = "Utilisateurs | مستخدمون"

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"
