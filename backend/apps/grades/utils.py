from decimal import Decimal, ROUND_HALF_UP
from django.db.models import Avg
from .models import Grade, Subject
from apps.students.models import Student


def calculate_student_average(student_id, academic_year_id, trimester=None):
    """Weighted average: sum(score * coefficient) / sum(coefficient)."""
    qs = Grade.objects.filter(
        student_id=student_id, academic_year_id=academic_year_id
    ).select_related("subject")

    if trimester is not None:
        qs = qs.filter(trimester=trimester)

    grades = list(qs)
    if not grades:
        return None

    total_weighted = sum(g.score * g.subject.coefficient for g in grades)
    total_coeff = sum(g.subject.coefficient for g in grades)

    if total_coeff == 0:
        return None

    avg = total_weighted / total_coeff
    return Decimal(avg).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def get_class_ranking(class_id, academic_year_id, trimester=None):
    """Students in a class sorted by weighted average descending."""
    students = Student.objects.filter(
        school_class_id=class_id, is_active=True
    ).order_by("full_name")

    subjects = Subject.objects.filter(
        level=students.first().level_id if students.exists() else 0,
        is_active=True,
    ).order_by("order")

    result = []
    for s in students:
        avg = calculate_student_average(s.id, academic_year_id, trimester)

        scores_qs = Grade.objects.filter(
            student=s, academic_year_id=academic_year_id
        ).select_related("subject")
        if trimester is not None:
            scores_qs = scores_qs.filter(trimester=trimester)

        scores = {g.subject_id: float(g.score) for g in scores_qs}

        result.append({
            "student_id": s.id,
            "full_name": s.full_name,
            "registration_number": s.registration_number,
            "photo": s.photo.url if s.photo else None,
            "average": float(avg) if avg is not None else None,
            "subject_scores": scores,
        })

    result.sort(key=lambda x: x["average"] if x["average"] is not None else -1, reverse=True)

    for i, item in enumerate(result):
        item["rank"] = i + 1

    return result, list(subjects.values("id", "name", "name_fr", "coefficient"))


def get_subject_stats(subject_id, academic_year_id, trimester):
    """Stats for a single subject in a trimester."""
    qs = Grade.objects.filter(
        subject_id=subject_id,
        academic_year_id=academic_year_id,
        trimester=trimester,
    )
    scores = list(qs.values_list("score", flat=True))
    if not scores:
        return {"min": 0, "max": 0, "average": 0, "pass_count": 0, "fail_count": 0, "total": 0}

    return {
        "min": float(min(scores)),
        "max": float(max(scores)),
        "average": round(float(sum(scores)) / len(scores), 2),
        "pass_count": sum(1 for s in scores if s >= 10),
        "fail_count": sum(1 for s in scores if s < 10),
        "total": len(scores),
    }
