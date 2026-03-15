from django.contrib import admin
from .models import Subject, AcademicYear, Grade


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ("name", "name_fr", "level", "coefficient", "order", "is_active")
    list_filter = ("level", "is_active")
    ordering = ("level", "order")


@admin.register(AcademicYear)
class AcademicYearAdmin(admin.ModelAdmin):
    list_display = ("name", "is_current", "start_date", "end_date")
    list_filter = ("is_current",)


@admin.register(Grade)
class GradeAdmin(admin.ModelAdmin):
    list_display = ("student", "subject", "academic_year", "trimester", "score")
    list_filter = ("academic_year", "trimester", "subject__level")
    search_fields = ("student__full_name", "student__registration_number")
