from io import BytesIO
from django.http import HttpResponse
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser

from apps.students.models import Student, Class, Parent
from apps.absences.models import Absence
from apps.grades.models import AcademicYear
from apps.grades.views import StudentBulletinView as BulletinLogic

from .excel_utils import (
    generate_students_excel,
    generate_absences_excel,
    generate_grades_excel,
    generate_template_excel,
    parse_students_excel,
)
from .pdf_utils import (
    generate_student_bulletin_pdf,
    generate_class_list_pdf,
    generate_absence_report_pdf,
)


def _excel_response(wb, filename):
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    resp = HttpResponse(
        buf.getvalue(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    resp["Content-Disposition"] = f'attachment; filename="{filename}"'
    return resp


def _pdf_response(buf, filename):
    resp = HttpResponse(buf.getvalue(), content_type="application/pdf")
    resp["Content-Disposition"] = f'attachment; filename="{filename}"'
    return resp


class ExportStudentsExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Student.objects.select_related("level", "school_class", "parent").all()
        level = request.query_params.get("level")
        if level:
            qs = qs.filter(level_id=level)
        cls = request.query_params.get("class")
        if cls:
            qs = qs.filter(school_class_id=cls)
        active = request.query_params.get("active")
        if active == "true":
            qs = qs.filter(is_active=True)
        elif active == "false":
            qs = qs.filter(is_active=False)

        wb = generate_students_excel(qs.order_by("full_name"))
        return _excel_response(wb, "students_export.xlsx")


class ExportAbsencesExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class")
        month = request.query_params.get("month")
        if not class_id or not month:
            return Response({"detail": "class and month required"}, status=400)
        wb = generate_absences_excel(int(class_id), month)
        return _excel_response(wb, f"absences_{month}.xlsx")


class ExportGradesExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class")
        year = request.query_params.get("year")
        trimester = request.query_params.get("trimester")
        if not all([class_id, year, trimester]):
            return Response({"detail": "class, year, trimester required"}, status=400)
        wb = generate_grades_excel(int(class_id), int(year), int(trimester))
        return _excel_response(wb, f"grades_T{trimester}.xlsx")


class ExportBulletinPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        student_id = request.query_params.get("student")
        year = request.query_params.get("year")
        trimester = request.query_params.get("trimester")
        if not all([student_id, year, trimester]):
            return Response({"detail": "student, year, trimester required"}, status=400)

        view = BulletinLogic()
        view.request = request
        view.format_kwarg = None
        resp = view.get(request, pk=int(student_id))
        if resp.status_code != 200:
            return resp

        buf = generate_student_bulletin_pdf(resp.data)
        return _pdf_response(buf, f"bulletin_{student_id}_T{trimester}.pdf")


class ExportClassBulletinsPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class")
        year = request.query_params.get("year")
        trimester = request.query_params.get("trimester")
        if not all([class_id, year, trimester]):
            return Response({"detail": "class, year, trimester required"}, status=400)

        students = Student.objects.filter(
            school_class_id=class_id, is_active=True
        ).order_by("full_name")

        if not students.exists():
            return Response({"detail": "No students"}, status=404)

        from apps.reports.pdf_utils import generate_class_bulletins_pdf

        bulletins = []
        for student in students:
            view = BulletinLogic()
            view.request = request
            view.format_kwarg = None
            resp = view.get(request, pk=student.id)
            if resp.status_code == 200:
                bulletins.append(resp.data)

        buf = generate_class_bulletins_pdf(bulletins)
        return _pdf_response(buf, f"bulletins_class_{class_id}_T{trimester}.pdf")


class ExportClassListPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        class_id = request.query_params.get("class")
        if not class_id:
            return Response({"detail": "class required"}, status=400)

        cls = Class.objects.select_related("level").filter(pk=class_id).first()
        if not cls:
            return Response({"detail": "class not found"}, status=404)

        students = Student.objects.filter(
            school_class=cls, is_active=True
        ).select_related("parent").order_by("full_name")

        buf = generate_class_list_pdf(students, cls.name, cls.level.name)
        return _pdf_response(buf, f"class_list_{class_id}.pdf")


class ImportStudentsExcelView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        file = request.FILES.get("file")
        if not file:
            return Response({"detail": "file required"}, status=400)

        valid_rows, errors = parse_students_excel(file)

        preview = request.query_params.get("preview") == "true"
        if preview or errors:
            preview_data = []
            for row in valid_rows[:5]:
                preview_data.append({
                    "registration_number": row["registration_number"],
                    "full_name": row["full_name"],
                    "date_of_birth": str(row["date_of_birth"]),
                    "level": row["level"].name,
                    "class": row["school_class"].name,
                })
            return Response({
                "created": 0,
                "valid_count": len(valid_rows),
                "errors": errors,
                "preview": preview_data,
            })

        created = 0
        for row in valid_rows:
            parent = None
            if row.get("father_name"):
                parent = Parent.objects.create(
                    father_name=row["father_name"],
                    mother_name=row.get("mother_name", ""),
                    phone=row.get("phone", ""),
                    address=row.get("address", ""),
                )
            Student.objects.create(
                registration_number=row["registration_number"],
                full_name=row["full_name"],
                date_of_birth=row["date_of_birth"],
                place_of_birth=row["place_of_birth"],
                document_number=row["document_number"],
                level=row["level"],
                school_class=row["school_class"],
                parent=parent,
            )
            created += 1

        return Response({"created": created, "errors": []})


class ImportTemplateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wb = generate_template_excel()
        return _excel_response(wb, "student_import_template.xlsx")
