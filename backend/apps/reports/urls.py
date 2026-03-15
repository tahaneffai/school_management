from django.urls import path
from .views import (
    ExportStudentsExcelView,
    ExportAbsencesExcelView,
    ExportGradesExcelView,
    ExportBulletinPDFView,
    ExportClassBulletinsPDFView,
    ExportClassListPDFView,
    ImportStudentsExcelView,
    ImportTemplateView,
)

urlpatterns = [
    path("export/students/excel/", ExportStudentsExcelView.as_view(), name="export-students-excel"),
    path("export/absences/excel/", ExportAbsencesExcelView.as_view(), name="export-absences-excel"),
    path("export/grades/excel/", ExportGradesExcelView.as_view(), name="export-grades-excel"),
    path("export/bulletin/pdf/", ExportBulletinPDFView.as_view(), name="export-bulletin-pdf"),
    path("export/class-bulletins/pdf/", ExportClassBulletinsPDFView.as_view(), name="export-class-bulletins-pdf"),
    path("export/class-list/pdf/", ExportClassListPDFView.as_view(), name="export-class-list-pdf"),
    path("import/students/excel/", ImportStudentsExcelView.as_view(), name="import-students-excel"),
    path("import/template/", ImportTemplateView.as_view(), name="import-template"),
]
