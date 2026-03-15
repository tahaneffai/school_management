from datetime import date
from decimal import Decimal
from django.db.models import Count, Q, Avg
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.students.models import Level, Class, Student
from apps.absences.models import Absence
from apps.grades.models import AcademicYear, Grade, Subject
from apps.grades.utils import calculate_student_average

WORKING_DAYS_PER_MONTH = 20


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = date.today()
        month_start = today.replace(day=1)

        students_data = self._students_stats(month_start, today)
        absences_data = self._absences_stats(
            month_start, today, students_data["active"]
        )
        grades_data = self._grades_stats()
        classes_data = self._classes_stats()

        return Response({
            "students": students_data,
            "absences": absences_data,
            "grades": grades_data,
            "classes": classes_data,
        })

    def _students_stats(self, month_start, today):
        total = Student.objects.count()
        active = Student.objects.filter(is_active=True).count()
        inactive = total - active

        by_level = []
        for lvl in Level.objects.order_by("order"):
            count = Student.objects.filter(level=lvl, is_active=True).count()
            cls_count = Class.objects.filter(level=lvl).count()
            by_level.append({
                "level_id": lvl.id,
                "level_name": lvl.name,
                "count": count,
                "classes": cls_count,
            })

        by_class = []
        for cls in Class.objects.select_related("level").order_by("level__order", "name"):
            count = Student.objects.filter(school_class=cls, is_active=True).count()
            by_class.append({
                "class_id": cls.id,
                "class_name": cls.name,
                "level_name": cls.level.name,
                "count": count,
            })

        new_this_month = Student.objects.filter(
            created_at__gte=month_start, created_at__lte=today
        ).count()

        return {
            "total": total,
            "active": active,
            "inactive": inactive,
            "by_level": by_level,
            "by_class": by_class,
            "new_this_month": new_this_month,
        }

    def _absences_stats(self, month_start, today, active_count):
        month_absences = Absence.objects.filter(
            date__gte=month_start, date__lte=today, status="absent"
        )
        total_this_month = month_absences.count()
        justified = month_absences.filter(justification="justified").count()
        unjustified = total_this_month - justified

        if active_count > 0:
            rate = 100 - (total_this_month / (active_count * WORKING_DAYS_PER_MONTH) * 100)
            rate = round(max(rate, 0), 1)
        else:
            rate = 100.0

        by_level = []
        for lvl in Level.objects.order_by("order"):
            cnt = Absence.objects.filter(
                date__gte=month_start,
                date__lte=today,
                status="absent",
                student__level=lvl,
            ).count()
            by_level.append({"level_name": lvl.name, "absences": cnt})

        most_absent = (
            Absence.objects.filter(
                date__gte=month_start, date__lte=today, status="absent"
            )
            .values("student_id", "student__full_name", "student__level__name")
            .annotate(count=Count("id"))
            .order_by("-count")[:5]
        )
        most_absent_list = [
            {
                "student_id": r["student_id"],
                "full_name": r["student__full_name"],
                "count": r["count"],
                "level": r["student__level__name"] or "",
            }
            for r in most_absent
        ]

        return {
            "total_this_month": total_this_month,
            "justified_this_month": justified,
            "unjustified_this_month": unjustified,
            "attendance_rate": rate,
            "by_level": by_level,
            "most_absent_students": most_absent_list,
        }

    def _grades_stats(self):
        try:
            year = AcademicYear.objects.get(is_current=True)
        except AcademicYear.DoesNotExist:
            return {
                "current_year": None,
                "overall_average": None,
                "by_level": [],
                "top_students": [],
            }

        all_grades = Grade.objects.filter(academic_year=year)
        agg = all_grades.aggregate(avg=Avg("score"))
        overall = round(float(agg["avg"]), 2) if agg["avg"] else None

        by_level = []
        for lvl in Level.objects.order_by("order"):
            lvl_agg = all_grades.filter(student__level=lvl).aggregate(avg=Avg("score"))
            avg_val = round(float(lvl_agg["avg"]), 2) if lvl_agg["avg"] else None
            by_level.append({"level_name": lvl.name, "average": avg_val})

        students = Student.objects.filter(is_active=True).select_related(
            "level", "school_class"
        )
        student_avgs = []
        for s in students:
            avg = calculate_student_average(s.id, year.id)
            if avg is not None:
                student_avgs.append({
                    "student_id": s.id,
                    "full_name": s.full_name,
                    "average": float(avg),
                    "level": s.level.name if s.level else "",
                    "class": str(s.school_class) if s.school_class else "",
                })

        student_avgs.sort(key=lambda x: x["average"], reverse=True)

        return {
            "current_year": year.name,
            "overall_average": overall,
            "by_level": by_level,
            "top_students": student_avgs[:5],
        }

    def _classes_stats(self):
        total = Class.objects.count()
        total_levels = Level.objects.count()
        with_teacher = Class.objects.filter(teacher__isnull=False).count()
        return {
            "total": total,
            "total_levels": total_levels,
            "with_teacher": with_teacher,
            "without_teacher": total - with_teacher,
        }
