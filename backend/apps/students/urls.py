from rest_framework.routers import DefaultRouter
from .views import LevelViewSet, ClassViewSet, StudentViewSet

router = DefaultRouter()
router.register("levels", LevelViewSet)
router.register("classes", ClassViewSet, basename="class")
router.register("students", StudentViewSet, basename="student")

urlpatterns = router.urls
