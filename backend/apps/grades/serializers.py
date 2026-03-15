from rest_framework import serializers
from .models import Subject, AcademicYear, Grade


class SubjectSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source="level.name", read_only=True)

    class Meta:
        model = Subject
        fields = "__all__"


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = "__all__"


class GradeSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_coefficient = serializers.DecimalField(
        source="subject.coefficient", max_digits=4, decimal_places=2, read_only=True
    )

    class Meta:
        model = Grade
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")


class BulkGradeItemSerializer(serializers.Serializer):
    student_id = serializers.IntegerField()
    score = serializers.DecimalField(max_digits=5, decimal_places=2)


class BulkGradeSerializer(serializers.Serializer):
    class_id = serializers.IntegerField()
    subject_id = serializers.IntegerField()
    academic_year_id = serializers.IntegerField()
    trimester = serializers.IntegerField()
    grades = BulkGradeItemSerializer(many=True)
