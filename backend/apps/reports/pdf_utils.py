from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm, mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable,
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import arabic_reshaper
from bidi.algorithm import get_display
import os

GREEN = colors.HexColor("#1B8F5A")
LIGHT_GREEN = colors.HexColor("#F0FFF4")
LIGHT_GRAY = colors.HexColor("#F4F6F5")
RED_TEXT = colors.HexColor("#DC2626")
GREEN_TEXT = colors.HexColor("#16A34A")


def ar(text):
    """Reshape and apply bidi for Arabic text in PDF."""
    if not text:
        return ""
    reshaped = arabic_reshaper.reshape(str(text))
    return get_display(reshaped)


def _get_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        "ArabicTitle", parent=styles["Title"],
        alignment=TA_CENTER, fontSize=16, spaceAfter=6,
    ))
    styles.add(ParagraphStyle(
        "ArabicSubtitle", parent=styles["Normal"],
        alignment=TA_CENTER, fontSize=10, textColor=colors.gray,
    ))
    styles.add(ParagraphStyle(
        "ArabicNormal", parent=styles["Normal"],
        alignment=TA_RIGHT, fontSize=10,
    ))
    return styles


def generate_student_bulletin_pdf(bulletin_data):
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=2 * cm, bottomMargin=2 * cm,
    )
    styles = _get_styles()
    elements = []

    b = bulletin_data
    tri_names = {1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث"}

    elements.append(HRFlowable(width="100%", thickness=3, color=GREEN, spaceAfter=10))
    elements.append(Paragraph(ar("مدرسة عمر ابن الخطاب للتعليم الأصيل"), styles["ArabicTitle"]))
    elements.append(Paragraph(ar("طنجة"), styles["ArabicSubtitle"]))
    elements.append(Spacer(1, 4 * mm))

    year_tri = f"{ar(tri_names.get(b['trimester'], ''))} — {ar(b['academic_year'])}"
    elements.append(Paragraph(year_tri, styles["ArabicSubtitle"]))
    elements.append(Spacer(1, 6 * mm))

    student = b["student"]
    info_data = [
        [ar(student.get("registration_number", "")), ar("رقم التسجيل"),
         ar(student.get("full_name", "")), ar("الاسم")],
        [ar(student.get("class", "")), ar("الفصل"),
         ar(student.get("level", "")), ar("المستوى")],
    ]
    info_table = Table(info_data, colWidths=[5.5 * cm, 3 * cm, 5.5 * cm, 3 * cm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_GRAY),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 8 * mm))

    grade_header = [ar("معدل الفصل"), ar("النقطة"), ar("المعامل"), ar("المادة")]
    grade_rows = [grade_header]
    for g in b.get("grades", []):
        score = g.get("score")
        score_str = str(score) if score is not None else "—"
        class_avg = g.get("class_average")
        class_avg_str = str(class_avg) if class_avg is not None else "—"
        grade_rows.append([
            ar(class_avg_str),
            ar(score_str),
            ar(str(g.get("coefficient", ""))),
            ar(g.get("subject_name", "")),
        ])

    grade_table = Table(grade_rows, colWidths=[3.5 * cm, 3.5 * cm, 3 * cm, 7 * cm])
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
    ]
    for i, g in enumerate(b.get("grades", []), 1):
        score = g.get("score")
        if score is not None:
            color = GREEN_TEXT if score >= 10 else RED_TEXT
            style_cmds.append(("TEXTCOLOR", (1, i), (1, i), color))
        if i % 2 == 0:
            style_cmds.append(("BACKGROUND", (0, i), (-1, i), LIGHT_GRAY))

    grade_table.setStyle(TableStyle(style_cmds))
    elements.append(grade_table)
    elements.append(Spacer(1, 8 * mm))

    tri_avg = b.get("trimester_average")
    annual_avg = b.get("annual_average")
    rank = b.get("rank")
    class_size = b.get("class_size")
    absences = b.get("absences_count", 0)

    def _appreciation(avg):
        if avg is None:
            return "—"
        if avg >= 18:
            return "ممتاز"
        if avg >= 15:
            return "جيد جداً"
        if avg >= 12:
            return "جيد"
        if avg >= 10:
            return "مقبول"
        return "ضعيف"

    summary_data = [
        [ar(f"{tri_avg}/20" if tri_avg else "—"), ar("المعدل الفصلي"),
         ar(f"{annual_avg}/20" if annual_avg else "—"), ar("المعدل السنوي")],
        [ar(f"{rank}/{class_size}" if rank else "—"), ar("الترتيب"),
         ar(str(absences)), ar("الغيابات")],
        [ar(_appreciation(tri_avg)), ar("التقدير"), "", ""],
    ]
    summary_table = Table(summary_data, colWidths=[5.5 * cm, 3 * cm, 5.5 * cm, 3 * cm])
    summary_table.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("BACKGROUND", (1, 0), (1, -1), LIGHT_GRAY),
        ("BACKGROUND", (3, 0), (3, -1), LIGHT_GRAY),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 15 * mm))

    from datetime import date as dt_date
    footer_data = [[ar(str(dt_date.today())), "", ar("توقيع المدير")]]
    footer_table = Table(footer_data, colWidths=[5.5 * cm, 6 * cm, 5.5 * cm])
    footer_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (0, 0), "LEFT"),
        ("ALIGN", (2, 0), (2, 0), "RIGHT"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.gray),
    ]))
    elements.append(footer_table)
    elements.append(HRFlowable(width="100%", thickness=1, color=GREEN, spaceBefore=4))

    doc.build(elements)
    buf.seek(0)
    return buf


def generate_class_list_pdf(students, class_name, level_name):
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=1.5 * cm, rightMargin=1.5 * cm,
                            topMargin=2 * cm, bottomMargin=2 * cm)
    styles = _get_styles()
    elements = []

    elements.append(HRFlowable(width="100%", thickness=3, color=GREEN, spaceAfter=10))
    elements.append(Paragraph(ar("مدرسة عمر ابن الخطاب للتعليم الأصيل"), styles["ArabicTitle"]))
    elements.append(Paragraph(ar(f"{level_name} — {class_name}"), styles["ArabicSubtitle"]))
    elements.append(Spacer(1, 8 * mm))

    header = [ar("الهاتف"), ar("ولي الأمر"), ar("تاريخ الميلاد"), ar("رقم التسجيل"), ar("الاسم الكامل"), ar("#")]
    data = [header]
    for i, s in enumerate(students, 1):
        data.append([
            ar(s.parent.phone if s.parent else ""),
            ar(s.parent.father_name if s.parent else ""),
            ar(s.date_of_birth.strftime("%Y-%m-%d") if s.date_of_birth else ""),
            ar(s.registration_number),
            ar(s.full_name),
            ar(str(i)),
        ])

    col_widths = [3 * cm, 4 * cm, 3 * cm, 3.5 * cm, 5 * cm, 1 * cm]
    table = Table(data, colWidths=col_widths)
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
    ]
    for i in range(2, len(data), 2):
        style_cmds.append(("BACKGROUND", (0, i), (-1, i), LIGHT_GRAY))
    table.setStyle(TableStyle(style_cmds))
    elements.append(table)

    doc.build(elements)
    buf.seek(0)
    return buf


def generate_absence_report_pdf(stats_data, class_name, month):
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm,
                            topMargin=2 * cm, bottomMargin=2 * cm)
    styles = _get_styles()
    elements = []

    elements.append(HRFlowable(width="100%", thickness=3, color=GREEN, spaceAfter=10))
    elements.append(Paragraph(ar("مدرسة عمر ابن الخطاب للتعليم الأصيل"), styles["ArabicTitle"]))
    elements.append(Paragraph(ar(f"تقرير الغيابات — {class_name} — {month}"), styles["ArabicSubtitle"]))
    elements.append(Spacer(1, 8 * mm))

    header = [ar("متأخر"), ar("غير مبرر"), ar("مبرر"), ar("إجمالي الغيابات"), ar("الاسم")]
    data = [header]
    for s in stats_data:
        data.append([
            ar(str(s.get("late_count", 0))),
            ar(str(s.get("unjustified", 0))),
            ar(str(s.get("justified", 0))),
            ar(str(s.get("total_absences", 0))),
            ar(s.get("full_name", "")),
        ])

    table = Table(data, colWidths=[2.5 * cm, 3 * cm, 2.5 * cm, 3.5 * cm, 5.5 * cm])
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
    ]
    for i, s in enumerate(stats_data, 1):
        if s.get("total_absences", 0) > 5:
            style_cmds.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#FEE2E2")))
    table.setStyle(TableStyle(style_cmds))
    elements.append(table)

    doc.build(elements)
    buf.seek(0)
    return buf


def generate_class_bulletins_pdf(bulletins_data):
    """Generate a single PDF with one bulletin per page."""
    if not bulletins_data:
        buf = BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=A4)
        doc.build([Spacer(1, 1)])
        buf.seek(0)
        return buf

    from reportlab.platypus import PageBreak

    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=2 * cm, bottomMargin=2 * cm,
    )
    styles = _get_styles()
    all_elements = []

    for idx, b in enumerate(bulletins_data):
        all_elements.extend(_build_bulletin_elements(b, styles))
        if idx < len(bulletins_data) - 1:
            all_elements.append(PageBreak())

    doc.build(all_elements)
    buf.seek(0)
    return buf


def _build_bulletin_elements(b, styles):
    """Build flowable elements for a single bulletin page."""
    elems = []
    tri_names = {1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث"}

    elems.append(HRFlowable(width="100%", thickness=3, color=GREEN, spaceAfter=10))
    elems.append(Paragraph(ar("مدرسة عمر ابن الخطاب للتعليم الأصيل"), styles["ArabicTitle"]))
    elems.append(Paragraph(ar("طنجة"), styles["ArabicSubtitle"]))
    elems.append(Spacer(1, 4 * mm))
    elems.append(Paragraph(
        f"{ar(tri_names.get(b['trimester'], ''))} — {ar(b['academic_year'])}",
        styles["ArabicSubtitle"],
    ))
    elems.append(Spacer(1, 6 * mm))

    st = b["student"]
    info = Table(
        [[ar(st.get("registration_number", "")), ar("رقم التسجيل"),
          ar(st.get("full_name", "")), ar("الاسم")],
         [ar(st.get("class", "")), ar("الفصل"),
          ar(st.get("level", "")), ar("المستوى")]],
        colWidths=[5.5 * cm, 3 * cm, 5.5 * cm, 3 * cm],
    )
    info.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_GRAY),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elems.append(info)
    elems.append(Spacer(1, 8 * mm))

    rows = [[ar("معدل الفصل"), ar("النقطة"), ar("المعامل"), ar("المادة")]]
    for g in b.get("grades", []):
        sc = g.get("score")
        ca = g.get("class_average")
        rows.append([
            ar(str(ca) if ca is not None else "—"),
            ar(str(sc) if sc is not None else "—"),
            ar(str(g.get("coefficient", ""))),
            ar(g.get("subject_name", "")),
        ])
    gt = Table(rows, colWidths=[3.5 * cm, 3.5 * cm, 3 * cm, 7 * cm])
    gs = [
        ("BACKGROUND", (0, 0), (-1, 0), GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
    ]
    for i, g in enumerate(b.get("grades", []), 1):
        sc = g.get("score")
        if sc is not None:
            gs.append(("TEXTCOLOR", (1, i), (1, i), GREEN_TEXT if sc >= 10 else RED_TEXT))
        if i % 2 == 0:
            gs.append(("BACKGROUND", (0, i), (-1, i), LIGHT_GRAY))
    gt.setStyle(TableStyle(gs))
    elems.append(gt)
    elems.append(Spacer(1, 8 * mm))

    ta = b.get("trimester_average")
    aa = b.get("annual_average")
    rk = b.get("rank")
    cs = b.get("class_size")
    ab = b.get("absences_count", 0)

    def _ap(avg):
        if avg is None: return "—"
        if avg >= 18: return "ممتاز"
        if avg >= 15: return "جيد جداً"
        if avg >= 12: return "جيد"
        if avg >= 10: return "مقبول"
        return "ضعيف"

    sm = Table(
        [[ar(f"{ta}/20" if ta else "—"), ar("المعدل الفصلي"),
          ar(f"{aa}/20" if aa else "—"), ar("المعدل السنوي")],
         [ar(f"{rk}/{cs}" if rk else "—"), ar("الترتيب"),
          ar(str(ab)), ar("الغيابات")],
         [ar(_ap(ta)), ar("التقدير"), "", ""]],
        colWidths=[5.5 * cm, 3 * cm, 5.5 * cm, 3 * cm],
    )
    sm.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.gray),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.gray),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("BACKGROUND", (1, 0), (1, -1), LIGHT_GRAY),
        ("BACKGROUND", (3, 0), (3, -1), LIGHT_GRAY),
    ]))
    elems.append(sm)

    return elems
