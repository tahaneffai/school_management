from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from apps.students.models import Student, Level


class Subject(models.Model):
    name = models.CharField(max_length=200)
    name_fr = models.CharField(max_length=200, blank=True)
    level = models.ForeignKey(
        Level, on_delete=models.CASCADE, related_name="subjects"
    )
    coefficient = models.DecimalField(max_digits=4, decimal_places=2, default=1.0)
    order = models.IntegerField(default=1)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["level", "order"]
        unique_together = ["name", "level"]

    def __str__(self):
        return f"{self.level.name} - {self.name}"


class AcademicYear(models.Model):
    name = models.CharField(max_length=50)
    is_current = models.BooleanField(default=False)
    start_date = models.DateField()
    end_date = models.DateField()

    class Meta:
        ordering = ["-start_date"]

    def save(self, *args, **kwargs):
        if self.is_current:
            AcademicYear.objects.exclude(pk=self.pk).update(is_current=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Grade(models.Model):
    TRIMESTER_CHOICES = [
        (1, "الفصل الأول"),
        (2, "الفصل الثاني"),
        (3, "الفصل الثالث"),
    ]

    student = models.ForeignKey(
        Student, on_delete=models.CASCADE, related_name="grades"
    )
    subject = models.ForeignKey(
        "Subject", on_delete=models.CASCADE, related_name="grades"
    )
    academic_year = models.ForeignKey(
        AcademicYear, on_delete=models.CASCADE, related_name="grades"
    )
    trimester = models.IntegerField(choices=TRIMESTER_CHOICES)
    score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(20)],
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="entered_grades",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ["student", "subject", "academic_year", "trimester"]
        ordering = ["student", "subject", "trimester"]

    def __str__(self):
        return f"{self.student.full_name} - {self.subject.name} - T{self.trimester}: {self.score}"
