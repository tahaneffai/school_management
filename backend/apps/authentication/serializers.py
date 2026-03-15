from rest_framework import serializers
from .models import CustomUser


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ("id", "username", "email", "role", "first_name", "last_name")


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class UserListSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    assigned_class = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = (
            "id", "username", "first_name", "last_name", "full_name",
            "role", "phone", "is_active", "date_joined", "assigned_class",
        )

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip()

    def get_assigned_class(self, obj):
        if obj.role != "teacher":
            return None
        cls = obj.classes.first()
        return {"id": cls.id, "name": str(cls)} if cls else None


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    assigned_class_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = CustomUser
        fields = (
            "username", "password", "first_name", "last_name",
            "role", "phone", "assigned_class_id",
        )

    def create(self, validated_data):
        assigned_class_id = validated_data.pop("assigned_class_id", None)
        password = validated_data.pop("password")
        user = CustomUser(**validated_data)
        user.set_password(password)
        user.save()

        if assigned_class_id and user.role == "teacher":
            from apps.students.models import Class
            Class.objects.filter(id=assigned_class_id).update(teacher=user)

        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    assigned_class_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = CustomUser
        fields = (
            "first_name", "last_name", "role", "phone",
            "is_active", "assigned_class_id",
        )

    def update(self, instance, validated_data):
        assigned_class_id = validated_data.pop("assigned_class_id", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if instance.role == "teacher" and assigned_class_id is not None:
            from apps.students.models import Class
            Class.objects.filter(teacher=instance).update(teacher=None)
            if assigned_class_id:
                Class.objects.filter(id=assigned_class_id).update(teacher=instance)
        elif instance.role != "teacher":
            from apps.students.models import Class
            Class.objects.filter(teacher=instance).update(teacher=None)

        return instance


class PasswordResetSerializer(serializers.Serializer):
    new_password = serializers.CharField(min_length=8)
    confirm_password = serializers.CharField(min_length=8)

    def validate(self, data):
        if data["new_password"] != data["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match"}
            )
        return data
