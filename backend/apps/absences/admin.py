from django.contrib import admin
from .models import Absence


@admin.register(Absence)
class AbsenceAdmin(admin.ModelAdmin):
    list_display = ("student", "date", "status", "justification", "school_class")
    list_filter = ("status", "justification", "date", "school_class")
    search_fields = ("student__full_name", "student__registration_number")
    date_hierarchy = "date"
