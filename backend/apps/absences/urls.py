from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    AbsenceViewSet,
    BulkAttendanceView,
    MonthlyStatsView,
    StudentAbsenceHistoryView,
)

router = DefaultRouter()
router.register("absences", AbsenceViewSet, basename="absence")

urlpatterns = [
    path("absences/bulk/", BulkAttendanceView.as_view(), name="bulk-attendance"),
    path("absences/stats/monthly/", MonthlyStatsView.as_view(), name="monthly-stats"),
    path(
        "absences/stats/student/<int:pk>/",
        StudentAbsenceHistoryView.as_view(),
        name="student-history",
    ),
] + router.urls
