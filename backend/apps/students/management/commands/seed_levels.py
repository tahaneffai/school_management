from datetime import date
from django.core.management.base import BaseCommand
from apps.students.models import Level, Class, Student


LEVELS = [
    "السنة الأولى ابتدائي",
    "السنة الثانية ابتدائي",
    "السنة الثالثة ابتدائي",
    "السنة الرابعة ابتدائي",
    "السنة الخامسة ابتدائي",
    "السنة السادسة ابتدائي",
]

SAMPLE_STUDENTS = [
    {"full_name": "محمد أمين بنعلي",       "dob": "2017-03-15", "pob": "طنجة",  "doc": "T123456"},
    {"full_name": "فاطمة الزهراء العلوي",  "dob": "2016-07-22", "pob": "طنجة",  "doc": "T234567"},
    {"full_name": "يوسف الإدريسي",         "dob": "2015-11-01", "pob": "تطوان", "doc": "T345678"},
    {"full_name": "مريم بنكيران",          "dob": "2014-05-10", "pob": "طنجة",  "doc": "T456789"},
    {"full_name": "أحمد الفاسي",           "dob": "2013-09-28", "pob": "فاس",   "doc": "T567890"},
    {"full_name": "خديجة المنصوري",        "dob": "2012-01-14", "pob": "طنجة",  "doc": "T678901"},
]


class Command(BaseCommand):
    help = "Créer les 6 niveaux, 12 classes et des élèves exemples"

    def handle(self, *args, **options):
        created_levels = 0
        created_classes = 0
        created_students = 0

        for order, name in enumerate(LEVELS, start=1):
            level, lv_created = Level.objects.get_or_create(
                name=name, defaults={"order": order}
            )
            if lv_created:
                created_levels += 1

            for section in ("الفصل أ", "الفصل ب"):
                _, cl_created = Class.objects.get_or_create(
                    name=section, level=level
                )
                if cl_created:
                    created_classes += 1

            sample = SAMPLE_STUDENTS[order - 1]
            first_class = level.classes.first()
            reg = f"STU-{order:03d}-001"
            _, st_created = Student.objects.get_or_create(
                registration_number=reg,
                defaults={
                    "full_name": sample["full_name"],
                    "date_of_birth": date.fromisoformat(sample["dob"]),
                    "place_of_birth": sample["pob"],
                    "document_number": sample["doc"],
                    "level": level,
                    "school_class": first_class,
                },
            )
            if st_created:
                created_students += 1

        self.stdout.write(self.style.SUCCESS(
            f"Terminé — {created_levels} niveaux, {created_classes} classes, "
            f"{created_students} élèves créés"
        ))
