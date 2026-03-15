from rest_framework import serializers
from .models import Absence


class AbsenceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    student_reg = serializers.CharField(
        source="student.registration_number", read_only=True
    )
    class_name = serializers.SerializerMethodField()
    marked_by_name = serializers.CharField(
        source="marked_by.username", read_only=True, default=None
    )

    class Meta:
        model = Absence
        fields = "__all__"
        read_only_fields = ("created_at",)

    def get_class_name(self, obj):
        return str(obj.school_class) if obj.school_class else None


class DailyAttendanceSerializer(serializers.Serializer):
    student_id = serializers.IntegerField()
    status = serializers.ChoiceField(choices=Absence.Status.choices)
    justification = serializers.ChoiceField(
        choices=Absence.Justification.choices, default="none"
    )
    reason = serializers.CharField(required=False, allow_blank=True, default="")


class MonthlyStatsSerializer(serializers.Serializer):
    student_id = serializers.IntegerField()
    full_name = serializers.CharField()
    total_absences = serializers.IntegerField()
    justified = serializers.IntegerField()
    unjustified = serializers.IntegerField()
    late_count = serializers.IntegerField()
