import calendar
from datetime import date, datetime
from io import BytesIO
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

from apps.students.models import Level, Class, Student, Parent
from apps.absences.models import Absence
from apps.grades.models import Grade, Subject, AcademicYear
from apps.grades.utils import calculate_student_average

GREEN_FILL = PatternFill(start_color="1B8F5A", end_color="1B8F5A", fill_type="solid")
ALT_FILL = PatternFill(start_color="F4F6F5", end_color="F4F6F5", fill_type="solid")
RED_FILL = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
YELLOW_FILL = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
GREEN_SCORE = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
RED_SCORE = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
WHITE_FONT = Font(bold=True, color="FFFFFF", size=11)
BOLD_FONT = Font(bold=True, size=11)
THIN_BORDER = Border(
    bottom=Side(style="thin", color="CCCCCC"),
)


def _apply_header_style(ws, row, col_count):
    for col in range(1, col_count + 1):
        cell = ws.cell(row=row, column=col)
        cell.fill = GREEN_FILL
        cell.font = WHITE_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")


def generate_students_excel(queryset):
    wb = Workbook()
    ws = wb.active
    ws.title = "قائمة التلاميذ"
    ws.sheet_view.rightToLeft = True

    headers = [
        "رقم التسجيل", "الاسم الكامل", "تاريخ الميلاد", "مكان الميلاد",
        "رقم الوثيقة", "المستوى", "الفصل", "اسم الأب", "رقم الهاتف",
        "الحالة الصحية", "الحالة",
    ]
    widths = [15, 25, 15, 20, 15, 25, 20, 20, 15, 30, 10]

    for i, h in enumerate(headers, 1):
        ws.cell(row=1, column=i, value=h)
        ws.column_dimensions[chr(64 + i) if i <= 26 else "A" + chr(64 + i - 26)].width = widths[i - 1]
    _apply_header_style(ws, 1, len(headers))

    for r, student in enumerate(queryset, 2):
        vals = [
            student.registration_number,
            student.full_name,
            student.date_of_birth.strftime("%Y-%m-%d") if student.date_of_birth else "",
            student.place_of_birth,
            student.document_number,
            student.level.name if student.level else "",
            student.school_class.name if student.school_class else "",
            student.parent.father_name if student.parent else "",
            student.parent.phone if student.parent else "",
            student.health_status,
            "نشط" if student.is_active else "غير نشط",
        ]
        for c, v in enumerate(vals, 1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = THIN_BORDER
            if r % 2 == 0:
                cell.fill = ALT_FILL

    return wb


def generate_absences_excel(class_id, month_str):
    wb = Workbook()
    ws = wb.active
    ws.title = "سجل الغيابات"
    ws.sheet_view.rightToLeft = True

    try:
        year_num, month_num = map(int, month_str.split("-"))
    except ValueError:
        return wb

    cls = Class.objects.select_related("level").filter(pk=class_id).first()
    cls_name = str(cls) if cls else ""
    days_in_month = calendar.monthrange(year_num, month_num)[1]

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=days_in_month + 2)
    title_cell = ws.cell(row=1, column=1, value=f"سجل الغيابات - {cls_name} - {month_str}")
    title_cell.font = BOLD_FONT
    title_cell.alignment = Alignment(horizontal="center")

    ws.cell(row=2, column=1, value="الاسم")
    for d in range(1, days_in_month + 1):
        ws.cell(row=2, column=d + 1, value=str(d))
    ws.cell(row=2, column=days_in_month + 2, value="الإجمالي")
    _apply_header_style(ws, 2, days_in_month + 2)
    ws.column_dimensions["A"].width = 25

    students = Student.objects.filter(
        school_class_id=class_id, is_active=True
    ).order_by("full_name")

    for r, student in enumerate(students, 3):
        ws.cell(row=r, column=1, value=student.full_name).alignment = Alignment(horizontal="right")
        total_abs = 0
        for d in range(1, days_in_month + 1):
            try:
                dt = date(year_num, month_num, d)
            except ValueError:
                continue
            absence = Absence.objects.filter(student=student, date=dt).first()
            cell = ws.cell(row=r, column=d + 1)
            cell.alignment = Alignment(horizontal="center")
            if absence and absence.status == "absent":
                cell.value = "غ"
                cell.fill = RED_FILL
                total_abs += 1
            elif absence and absence.status == "late":
                cell.value = "م"
                cell.fill = YELLOW_FILL
        total_cell = ws.cell(row=r, column=days_in_month + 2, value=total_abs)
        total_cell.font = BOLD_FONT
        total_cell.alignment = Alignment(horizontal="center")

    return wb


def generate_grades_excel(class_id, year_id, trimester):
    wb = Workbook()
    ws = wb.active
    ws.title = "كشف النقط"
    ws.sheet_view.rightToLeft = True

    cls = Class.objects.select_related("level").filter(pk=class_id).first()
    if not cls:
        return wb

    tri_names = {1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث"}
    year = AcademicYear.objects.filter(pk=year_id).first()
    subjects = Subject.objects.filter(level=cls.level, is_active=True).order_by("order")
    col_count = len(subjects) + 2

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=col_count)
    title = f"كشف النقط - {cls} - {tri_names.get(trimester, '')} - {year.name if year else ''}"
    ws.cell(row=1, column=1, value=title).font = BOLD_FONT

    ws.cell(row=2, column=1, value="الاسم")
    ws.column_dimensions["A"].width = 25
    for i, subj in enumerate(subjects, 2):
        cell = ws.cell(row=2, column=i, value=f"{subj.name} ({subj.coefficient})")
        cell.alignment = Alignment(horizontal="center", wrap_text=True)
    ws.cell(row=2, column=len(subjects) + 2, value="المعدل")
    _apply_header_style(ws, 2, col_count)

    students = Student.objects.filter(
        school_class_id=class_id, is_active=True
    ).order_by("full_name")

    for r, student in enumerate(students, 3):
        ws.cell(row=r, column=1, value=student.full_name).alignment = Alignment(horizontal="right")
        for i, subj in enumerate(subjects, 2):
            grade = Grade.objects.filter(
                student=student, subject=subj, academic_year_id=year_id, trimester=trimester
            ).first()
            cell = ws.cell(row=r, column=i)
            cell.alignment = Alignment(horizontal="center")
            if grade:
                cell.value = float(grade.score)
                cell.fill = GREEN_SCORE if grade.score >= 10 else RED_SCORE

        avg = calculate_student_average(student.id, year_id, trimester)
        avg_cell = ws.cell(row=r, column=col_count)
        avg_cell.alignment = Alignment(horizontal="center")
        if avg is not None:
            avg_cell.value = float(avg)
            avg_cell.font = BOLD_FONT

    avg_row = len(students) + 3
    ws.cell(row=avg_row, column=1, value="معدل القسم").font = BOLD_FONT
    for i, subj in enumerate(subjects, 2):
        grades = Grade.objects.filter(
            subject=subj, academic_year_id=year_id, trimester=trimester,
            student__school_class_id=class_id
        ).values_list("score", flat=True)
        if grades:
            ws.cell(row=avg_row, column=i, value=round(sum(float(s) for s in grades) / len(grades), 2)).font = BOLD_FONT

    return wb


def generate_template_excel():
    wb = Workbook()
    ws = wb.active
    ws.title = "نموذج استيراد التلاميذ"
    ws.sheet_view.rightToLeft = True

    headers = [
        "رقم التسجيل", "الاسم الكامل", "تاريخ الميلاد", "مكان الميلاد",
        "رقم الوثيقة", "المستوى", "الفصل", "اسم الأب", "اسم الأم",
        "رقم الهاتف", "العنوان",
    ]
    widths = [15, 25, 15, 20, 15, 25, 15, 20, 20, 15, 30]

    for i, h in enumerate(headers, 1):
        ws.cell(row=1, column=i, value=h)
    _apply_header_style(ws, 1, len(headers))

    for i, w in enumerate(widths, 1):
        ws.column_dimensions[chr(64 + i) if i <= 26 else "A" + chr(64 + i - 26)].width = w

    example = [
        "STU-999-001", "محمد أحمد", "2015-09-01", "طنجة",
        "DOC-001", "السنة الأولى ابتدائي", "الفصل أ",
        "أحمد محمد", "فاطمة علي", "0600000000", "طنجة، حي المنار",
    ]
    for c, v in enumerate(example, 1):
        ws.cell(row=2, column=c, value=v)

    return wb


def parse_students_excel(file):
    try:
        wb = load_workbook(file, read_only=True)
    except Exception:
        return [], [{"row": 0, "field": "file", "message": "ملف غير صالح"}]

    ws = wb.active
    rows = list(ws.iter_rows(min_row=1, values_only=True))
    if not rows:
        return [], [{"row": 0, "field": "file", "message": "الملف فارغ"}]

    header_map = {}
    expected = {
        "رقم التسجيل": "registration_number",
        "الاسم الكامل": "full_name",
        "تاريخ الميلاد": "date_of_birth",
        "مكان الميلاد": "place_of_birth",
        "رقم الوثيقة": "document_number",
        "المستوى": "level",
        "الفصل": "class",
        "اسم الأب": "father_name",
        "اسم الأم": "mother_name",
        "رقم الهاتف": "phone",
        "العنوان": "address",
    }
    for i, val in enumerate(rows[0]):
        if val and str(val).strip() in expected:
            header_map[expected[str(val).strip()]] = i

    required = ["registration_number", "full_name", "date_of_birth", "place_of_birth", "document_number", "level", "class"]
    for req in required:
        if req not in header_map:
            return [], [{"row": 1, "field": req, "message": f"العمود مفقود: {req}"}]

    valid = []
    errors = []
    level_cache = {}
    class_cache = {}

    for row_idx, row in enumerate(rows[1:], 2):
        def cell(key):
            idx = header_map.get(key)
            if idx is not None and idx < len(row):
                v = row[idx]
                return str(v).strip() if v is not None else ""
            return ""

        for req in required:
            if not cell(req):
                errors.append({"row": row_idx, "field": req, "message": "حقل مطلوب فارغ"})

        if any(e["row"] == row_idx for e in errors):
            continue

        reg = cell("registration_number")
        if Student.objects.filter(registration_number=reg).exists():
            errors.append({"row": row_idx, "field": "registration_number", "message": "رقم تسجيل مكرر"})
            continue

        dob_str = cell("date_of_birth")
        dob = None
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y"):
            try:
                dob = datetime.strptime(dob_str, fmt).date()
                break
            except ValueError:
                continue
        if isinstance(dob_str, datetime):
            dob = dob_str.date()
        if dob is None:
            errors.append({"row": row_idx, "field": "date_of_birth", "message": "تنسيق تاريخ خاطئ"})
            continue

        level_name = cell("level")
        if level_name not in level_cache:
            lvl = Level.objects.filter(name=level_name).first()
            level_cache[level_name] = lvl
        level_obj = level_cache[level_name]
        if not level_obj:
            errors.append({"row": row_idx, "field": "level", "message": f"المستوى غير موجود: {level_name}"})
            continue

        class_name = cell("class")
        cache_key = f"{level_obj.id}_{class_name}"
        if cache_key not in class_cache:
            cls = Class.objects.filter(level=level_obj, name=class_name).first()
            class_cache[cache_key] = cls
        class_obj = class_cache[cache_key]
        if not class_obj:
            errors.append({"row": row_idx, "field": "class", "message": f"الفصل غير موجود: {class_name}"})
            continue

        valid.append({
            "registration_number": reg,
            "full_name": cell("full_name"),
            "date_of_birth": dob,
            "place_of_birth": cell("place_of_birth"),
            "document_number": cell("document_number"),
            "level": level_obj,
            "school_class": class_obj,
            "father_name": cell("father_name"),
            "mother_name": cell("mother_name"),
            "phone": cell("phone"),
            "address": cell("address"),
        })

    return valid, errors
