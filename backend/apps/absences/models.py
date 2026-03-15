from django.conf import settings
from django.db import models
from apps.students.models import Student, Class


class Absence(models.Model):
    class Status(models.TextChoices):
        ABSENT = "absent", "غائب"
        PRESENT = "present", "حاضر"
        LATE = "late", "متأخر"

    class Justification(models.TextChoices):
        NONE = "none", "غير محدد"
        JUSTIFIED = "justified", "مبرر"
        UNJUSTIFIED = "unjustified", "غير مبرر"

    student = models.ForeignKey(
        Student, on_delete=models.CASCADE, related_name="absences"
    )
    school_class = models.ForeignKey(
        Class, on_delete=models.CASCADE, related_name="absences", null=True
    )
    date = models.DateField()
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PRESENT
    )
    justification = models.CharField(
        max_length=15, choices=Justification.choices, default=Justification.NONE
    )
    reason = models.TextField(blank=True)
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="marked_absences",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["student", "date"]
        ordering = ["-date"]

    def __str__(self):
        return f"{self.student.full_name} - {self.date} - {self.status}"
