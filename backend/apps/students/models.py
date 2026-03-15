from django.conf import settings
from django.db import models


class Level(models.Model):
    name = models.CharField(max_length=100)
    order = models.IntegerField(default=1)

    class Meta:
        ordering = ["order"]
        verbose_name = "Niveau | المستوى"
        verbose_name_plural = "Niveaux | المستويات"

    def __str__(self):
        return self.name


class Class(models.Model):
    name = models.CharField(max_length=100)
    level = models.ForeignKey(
        Level,
        on_delete=models.CASCADE,
        related_name="classes",
    )
    teacher = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="classes",
        limit_choices_to={"role": "teacher"},
    )

    class Meta:
        ordering = ["level__order", "name"]
        verbose_name = "Classe | القسم"
        verbose_name_plural = "Classes | الأقسام"

    def __str__(self):
        return f"{self.level.name} - {self.name}"


class Parent(models.Model):
    father_name = models.CharField(max_length=200)
    mother_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=20)
    address = models.TextField()

    class Meta:
        verbose_name = "Parent | ولي الأمر"
        verbose_name_plural = "Parents | أولياء الأمور"

    def __str__(self):
        return self.father_name


class Student(models.Model):
    registration_number = models.CharField(max_length=50, unique=True)
    full_name = models.CharField(max_length=200)
    date_of_birth = models.DateField()
    place_of_birth = models.CharField(max_length=200)
    document_number = models.CharField(max_length=100)
    level = models.ForeignKey(
        Level,
        on_delete=models.SET_NULL,
        null=True,
        related_name="students",
    )
    school_class = models.ForeignKey(
        Class,
        on_delete=models.SET_NULL,
        null=True,
        related_name="students",
    )
    parent = models.OneToOneField(
        Parent,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    photo = models.ImageField(upload_to="students/photos/", null=True, blank=True)
    health_status = models.TextField(blank=True)
    observations = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["full_name"]
        verbose_name = "Élève | تلميذ"
        verbose_name_plural = "Élèves | تلاميذ"

    def __str__(self):
        return self.full_name
