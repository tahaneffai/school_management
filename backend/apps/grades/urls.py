from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    SubjectViewSet,
    AcademicYearViewSet,
    GradeViewSet,
    BulkGradeView,
    ClassGradesView,
    StudentBulletinView,
)

router = DefaultRouter()
router.register("subjects", SubjectViewSet, basename="subject")
router.register("academic-years", AcademicYearViewSet, basename="academic-year")
router.register("grades", GradeViewSet, basename="grade")

urlpatterns = [
    path("grades/bulk/", BulkGradeView.as_view(), name="bulk-grades"),
    path("grades/class/", ClassGradesView.as_view(), name="class-grades"),
    path("grades/bulletin/<int:pk>/", StudentBulletinView.as_view(), name="student-bulletin"),
] + router.urls
