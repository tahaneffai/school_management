from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db.models import Q

from .models import Level, Class, Student
from .serializers import (
    LevelSerializer,
    ClassSerializer,
    StudentListSerializer,
    StudentDetailSerializer,
)

STUDENT_WRITE_ROLES = ("admin", "secretary")


class LevelViewSet(viewsets.ModelViewSet):
    queryset = Level.objects.all().order_by("order")
    serializer_class = LevelSerializer
    permission_classes = [IsAuthenticated]


class ClassViewSet(viewsets.ModelViewSet):
    serializer_class = ClassSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Class.objects.select_related("level", "teacher").all()
        level = self.request.query_params.get("level")
        if level:
            qs = qs.filter(level_id=level)
        return qs


class StudentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _check_write_role(self, request):
        if request.user.role not in STUDENT_WRITE_ROLES:
            return Response(
                {"detail": "ليس لديك صلاحية"},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    def get_queryset(self):
        qs = Student.objects.select_related("level", "school_class", "parent").all()

        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(full_name__icontains=search)
                | Q(registration_number__icontains=search)
                | Q(document_number__icontains=search)
            )

        level = self.request.query_params.get("level")
        if level:
            qs = qs.filter(level_id=level)

        school_class = self.request.query_params.get("class")
        if school_class:
            qs = qs.filter(school_class_id=school_class)

        active = self.request.query_params.get("active")
        if active is not None:
            qs = qs.filter(is_active=active.lower() in ("true", "1", "yes"))

        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return StudentListSerializer
        return StudentDetailSerializer

    def _build_nested_data(self, request):
        data = request.data.copy()
        parent = {}
        keys_to_remove = []
        for key in list(data.keys()):
            if key.startswith("parent."):
                field = key[len("parent."):]
                parent[field] = data[key]
                keys_to_remove.append(key)
        for key in keys_to_remove:
            del data[key]
        if parent:
            data["parent"] = parent
        return data

    def create(self, request, *args, **kwargs):
        denied = self._check_write_role(request)
        if denied:
            return denied
        data = self._build_nested_data(request)
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        denied = self._check_write_role(request)
        if denied:
            return denied
        instance = self.get_object()
        data = self._build_nested_data(request)
        serializer = self.get_serializer(instance, data=data, partial=kwargs.get("partial", False))
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def partial_update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        denied = self._check_write_role(request)
        if denied:
            return denied
        student = self.get_object()
        student.is_active = False
        student.save()
        return Response(
            {"detail": "تم إلغاء تفعيل التلميذ بنجاح"},
            status=status.HTTP_200_OK,
        )
