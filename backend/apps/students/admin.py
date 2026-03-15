from django.contrib import admin
from .models import Level, Class, Parent, Student


@admin.register(Level)
class LevelAdmin(admin.ModelAdmin):
    list_display = ("name", "order")
    ordering = ("order",)


@admin.register(Class)
class ClassAdmin(admin.ModelAdmin):
    list_display = ("__str__", "level", "teacher")
    list_filter = ("level",)


@admin.register(Parent)
class ParentAdmin(admin.ModelAdmin):
    list_display = ("father_name", "mother_name", "phone")
    search_fields = ("father_name", "mother_name", "phone")


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ("full_name", "registration_number", "level", "school_class", "is_active")
    list_filter = ("level", "school_class", "is_active")
    search_fields = ("full_name", "registration_number", "document_number")
