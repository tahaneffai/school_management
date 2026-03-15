from rest_framework import serializers
from .models import Level, Class, Parent, Student


class LevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Level
        fields = "__all__"


class ClassSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source="level.name", read_only=True)
    teacher_name = serializers.CharField(
        source="teacher.username", read_only=True, default=None
    )

    class Meta:
        model = Class
        fields = "__all__"


class ParentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Parent
        fields = "__all__"


class StudentListSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source="level.name", read_only=True, default=None)
    class_name = serializers.CharField(source="school_class.name", read_only=True, default=None)
    parent_name = serializers.CharField(source="parent.father_name", read_only=True, default=None)
    parent_phone = serializers.CharField(source="parent.phone", read_only=True, default=None)

    class Meta:
        model = Student
        fields = (
            "id",
            "registration_number",
            "full_name",
            "date_of_birth",
            "level",
            "level_name",
            "school_class",
            "class_name",
            "parent_name",
            "parent_phone",
            "photo",
            "is_active",
        )


class StudentDetailSerializer(serializers.ModelSerializer):
    parent = ParentSerializer(required=False, allow_null=True)

    class Meta:
        model = Student
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")

    def create(self, validated_data):
        parent_data = validated_data.pop("parent", None)
        if parent_data:
            parent = Parent.objects.create(**parent_data)
            validated_data["parent"] = parent
        return Student.objects.create(**validated_data)

    def update(self, instance, validated_data):
        parent_data = validated_data.pop("parent", None)

        if parent_data is not None:
            if instance.parent:
                for attr, value in parent_data.items():
                    setattr(instance.parent, attr, value)
                instance.parent.save()
            else:
                instance.parent = Parent.objects.create(**parent_data)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance
