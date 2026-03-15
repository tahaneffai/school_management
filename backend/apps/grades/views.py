from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import Student
from apps.absences.models import Absence
from .models import Subject, AcademicYear, Grade
from .serializers import (
    SubjectSerializer,
    AcademicYearSerializer,
    GradeSerializer,
    BulkGradeSerializer,
)
from .utils import calculate_student_average, get_class_ranking, get_subject_stats


class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Subject.objects.select_related("level").filter(is_active=True)
        level = self.request.query_params.get("level")
        if level:
            qs = qs.filter(level_id=level)
        return qs


class AcademicYearViewSet(viewsets.ModelViewSet):
    queryset = AcademicYear.objects.all()
    serializer_class = AcademicYearSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=["get"])
    def current(self, request):
        try:
            year = AcademicYear.objects.get(is_current=True)
            return Response(AcademicYearSerializer(year).data)
        except AcademicYear.DoesNotExist:
            return Response(
                {"detail": "No current academic year set"},
                status=status.HTTP_404_NOT_FOUND,
            )


class GradeViewSet(viewsets.ModelViewSet):
    serializer_class = GradeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Grade.objects.select_related("student", "subject", "academic_year").all()
        for param, field in [
            ("student", "student_id"),
            ("subject", "subject_id"),
            ("year", "academic_year_id"),
            ("trimester", "trimester"),
        ]:
            val = self.request.query_params.get(param)
            if val:
                qs = qs.filter(**{field: val})
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class BulkGradeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from apps.students.models import Class

        ser = BulkGradeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data

        if request.user.role == "teacher":
            if not Class.objects.filter(id=d["class_id"], teacher=request.user).exists():
                return Response(
                    {"detail": "ليس لديك صلاحية — هذا الفصل غير مخصص لك"},
                    status=status.HTTP_403_FORBIDDEN,
                )

        created = 0
        updated = 0
        for item in d["grades"]:
            _, was_created = Grade.objects.update_or_create(
                student_id=item["student_id"],
                subject_id=d["subject_id"],
                academic_year_id=d["academic_year_id"],
                trimester=d["trimester"],
                defaults={
                    "score": item["score"],
                    "created_by": request.user,
                },
            )
            if was_created:
                created += 1
            else:
                updated += 1

        return Response({"created": created, "updated": updated})


class ClassGradesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class_id")
        year_id = request.query_params.get("year")
        trimester = request.query_params.get("trimester")

        if not all([class_id, year_id, trimester]):
            return Response(
                {"detail": "class_id, year, and trimester are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        trimester = int(trimester)
        ranking, subjects = get_class_ranking(
            int(class_id), int(year_id), trimester
        )

        return Response({"subjects": subjects, "students": ranking})


class StudentBulletinView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        year_id = request.query_params.get("year")
        trimester = request.query_params.get("trimester")

        if not year_id or not trimester:
            return Response(
                {"detail": "year and trimester are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        trimester = int(trimester)

        try:
            student = Student.objects.select_related(
                "level", "school_class"
            ).get(pk=pk)
        except Student.DoesNotExist:
            return Response(
                {"detail": "Student not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        year = AcademicYear.objects.get(pk=year_id)

        subjects = Subject.objects.filter(
            level=student.level, is_active=True
        ).order_by("order")

        grades_qs = Grade.objects.filter(
            student=student, academic_year=year, trimester=trimester
        ).select_related("subject")
        score_map = {g.subject_id: g.score for g in grades_qs}

        grade_rows = []
        for subj in subjects:
            class_avg_obj = Grade.objects.filter(
                subject=subj,
                academic_year=year,
                trimester=trimester,
                student__school_class=student.school_class,
            )
            scores = list(class_avg_obj.values_list("score", flat=True))
            class_avg = round(sum(float(s) for s in scores) / len(scores), 2) if scores else None

            grade_rows.append({
                "subject_name": subj.name,
                "subject_name_fr": subj.name_fr,
                "coefficient": float(subj.coefficient),
                "score": float(score_map[subj.id]) if subj.id in score_map else None,
                "class_average": class_avg,
            })

        tri_avg = calculate_student_average(pk, year.id, trimester)
        annual_avg = calculate_student_average(pk, year.id)

        ranking, _ = get_class_ranking(
            student.school_class_id, year.id, trimester
        )
        rank = None
        class_size = len(ranking)
        for r in ranking:
            if r["student_id"] == pk:
                rank = r["rank"]
                break

        absences_count = Absence.objects.filter(
            student=student,
            date__gte=year.start_date,
            date__lte=year.end_date,
            status="absent",
        ).count()

        return Response({
            "student": {
                "id": student.id,
                "full_name": student.full_name,
                "registration_number": student.registration_number,
                "level": student.level.name if student.level else "",
                "class": str(student.school_class) if student.school_class else "",
                "photo": student.photo.url if student.photo else None,
            },
            "academic_year": year.name,
            "trimester": trimester,
            "grades": grade_rows,
            "trimester_average": float(tri_avg) if tri_avg else None,
            "annual_average": float(annual_avg) if annual_avg else None,
            "rank": rank,
            "class_size": class_size,
            "absences_count": absences_count,
        })
