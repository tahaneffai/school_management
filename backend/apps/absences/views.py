from datetime import date
from django.db.models import Q, Count, Case, When, IntegerField
from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import Student
from .models import Absence
from .serializers import (
    AbsenceSerializer,
    DailyAttendanceSerializer,
    MonthlyStatsSerializer,
)


class AbsenceViewSet(viewsets.ModelViewSet):
    serializer_class = AbsenceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Absence.objects.select_related(
            "student", "school_class", "school_class__level", "marked_by"
        ).all()

        student = self.request.query_params.get("student")
        if student:
            qs = qs.filter(student_id=student)

        school_class = self.request.query_params.get("class")
        if school_class:
            qs = qs.filter(school_class_id=school_class)

        d = self.request.query_params.get("date")
        if d:
            qs = qs.filter(date=d)

        month = self.request.query_params.get("month")
        if month:
            try:
                year, m = month.split("-")
                qs = qs.filter(date__year=int(year), date__month=int(m))
            except ValueError:
                pass

        return qs

    def perform_create(self, serializer):
        serializer.save(marked_by=self.request.user)


class BulkAttendanceView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from apps.students.models import Class

        class_id = request.data.get("class_id")
        att_date = request.data.get("date", str(date.today()))
        records = request.data.get("records", [])

        if not class_id or not records:
            return Response(
                {"detail": "class_id and records are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.user.role == "teacher":
            if not Class.objects.filter(id=class_id, teacher=request.user).exists():
                return Response(
                    {"detail": "ليس لديك صلاحية — هذا الفصل غير مخصص لك"},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if request.user.role == "secretary":
            return Response(
                {"detail": "ليس لديك صلاحية لتسجيل الحضور"},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = DailyAttendanceSerializer(data=records, many=True)
        serializer.is_valid(raise_exception=True)

        created = 0
        updated = 0
        for rec in serializer.validated_data:
            obj, was_created = Absence.objects.update_or_create(
                student_id=rec["student_id"],
                date=att_date,
                defaults={
                    "school_class_id": class_id,
                    "status": rec["status"],
                    "justification": rec.get("justification", "none"),
                    "reason": rec.get("reason", ""),
                    "marked_by": request.user,
                },
            )
            if was_created:
                created += 1
            else:
                updated += 1

        return Response(
            {"created": created, "updated": updated},
            status=status.HTTP_200_OK,
        )


class MonthlyStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class")
        month = request.query_params.get("month")

        if not class_id or not month:
            return Response(
                {"detail": "class and month params required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            year, m = month.split("-")
            year, m = int(year), int(m)
        except ValueError:
            return Response(
                {"detail": "month must be YYYY-MM"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        students = Student.objects.filter(
            school_class_id=class_id, is_active=True
        ).order_by("full_name")

        stats = []
        for s in students:
            absences = Absence.objects.filter(
                student=s, date__year=year, date__month=m
            ).exclude(status="present")

            total = absences.filter(status="absent").count()
            justified = absences.filter(
                status="absent", justification="justified"
            ).count()
            unjustified = absences.filter(
                status="absent", justification="unjustified"
            ).count()
            late = absences.filter(status="late").count()

            stats.append({
                "student_id": s.id,
                "full_name": s.full_name,
                "total_absences": total,
                "justified": justified,
                "unjustified": unjustified,
                "late_count": late,
            })

        serializer = MonthlyStatsSerializer(stats, many=True)
        return Response(serializer.data)


class StudentAbsenceHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        year = request.query_params.get("year", str(date.today().year))
        try:
            year = int(year)
        except ValueError:
            return Response(
                {"detail": "year must be an integer"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        result = []
        for m in range(1, 13):
            absences = Absence.objects.filter(
                student_id=pk, date__year=year, date__month=m
            ).exclude(status="present")

            total = absences.filter(status="absent").count()
            justified = absences.filter(
                status="absent", justification="justified"
            ).count()
            unjustified = absences.filter(
                status="absent", justification="unjustified"
            ).count()

            if total > 0 or unjustified > 0 or justified > 0:
                result.append({
                    "month": f"{year}-{m:02d}",
                    "absences": total,
                    "justified": justified,
                    "unjustified": unjustified,
                })

        return Response(result)
