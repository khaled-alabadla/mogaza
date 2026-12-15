"""
«الشكاوى المستعجلة» — the call centre's messages, pasted as they are, confirmed once dealt with:

    GET    /api/pressing-complaints/            ?status=pending|confirmed  ?search=
    POST   /api/pressing-complaints/            {"text": "شكوى رقم/64453\n…"}
    DELETE /api/pressing-complaints/{id}/       (soft delete, admin can restore)
    POST   /api/pressing-complaints/{id}/confirm/   {"confirmed": true|false}
    GET    /api/pressing-complaints/export/     the list's filters → Excel (.xlsx)

No table of their own: they are kept in the circulars' table (Circular), told apart by a title of their
own («شكوى مستعجلة رقم/64453»); `body` holds the message, `pinned` says it is confirmed. The circulars'
API and the home page leave them out.
Permissions: the urgent complaints' keys — urgent.view, urgent.edit (add / confirm / delete), urgent.export.
"""
import re
from types import SimpleNamespace

from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.audit.models import AuditLog
from apps.common.params import text_param
from apps.locations.models import PRESSING_MARKER as MARKER
from apps.locations.models import Circular
from apps.locations.serializers import TrackedSerializer
from apps.locations.text import clean_text
from apps.locations.views import TrackedViewSet

from .excel import build_workbook, xlsx_response
from .urgent_views import UrgentPermission

TEXT_LIMIT = 5000
NOT_A_MESSAGE = "لم نتعرف على هذا النص: الصق نص الشكوى كما وصل، ويبدأ بـ «شكوى رقم/…»."
_SIGNATURE = ("مركز خدمات الجمهور", "بلدية غزة")
_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
_INVISIBLE = re.compile(r"[​-‏‪-‮⁦-⁩﻿]")
_NUMBER = re.compile(r"شكوى\s*رقم\s*[/:\\-]?\s*(\d+)")
_NAME = re.compile(r"^المواطن\s*[/:\\-]?\s*(.*)$")
_PHONE = re.compile(r"(?:رقم\s*)?(?:الجوال|الهاتف)\s*[/:\\-]?\s*(\d[\d\s-]*)")
_DAYS = re.compile(r"مقدمة\s*منذ\s*[/:\\-]?\s*(\d+)")


def parse_message(text):
    """
    The parts of a call-centre message (the same layout as «الشكاوى العاجلة»'s paste):
    number / type / address / citizen / phone / «مقدمة منذ» / the citizen's words (between stars) / signature.
    """
    # line by line (ascii_digits would join the lines): Arabic digits become 0-9, invisible marks go
    lines = [line.strip() for line in _INVISIBLE.sub("", str(text or "")).translate(_DIGITS).splitlines()]
    lines = [line for line in lines if line]

    def find(pattern):
        for i, line in enumerate(lines):
            match = pattern.search(line)
            if match:
                return i, match.group(1).strip()
        return -1, ""

    number_at, number = find(_NUMBER)
    name_at, name = find(_NAME)
    phone_at, phone = find(_PHONE)
    days_at, days = find(_DAYS)
    # between the number and the citizen: the type, then the address
    stops = [at for at in (name_at, phone_at, days_at) if at > number_at]
    between = lines[number_at + 1:min(stops, default=len(lines))] if number_at >= 0 else []
    last = max(number_at, name_at, phone_at, days_at)
    details = [line for line in lines[last + 1:] if line not in _SIGNATURE] if last >= 0 else []
    return {
        "number": number,
        "category": between[0] if between else "",
        "address": "\n".join(between[1:]),
        "name": name,
        "phone": re.sub(r"[\s-]", "", phone),
        "days": int(days) if days else None,
        "details": " ".join(details).replace("*", "").strip(" .،,") if details else "",
    }


def pressing_queryset():
    return Circular.objects.filter(title__startswith=MARKER)


class PressingComplaintSerializer(TrackedSerializer):
    text = serializers.CharField(source="body", max_length=TEXT_LIMIT, error_messages={
        "blank": "الصق نص الشكوى.", "required": "الصق نص الشكوى.",
        "max_length": f"النص طويل جداً (الحد الأقصى {TEXT_LIMIT} حرف)."})
    confirmed = serializers.BooleanField(source="pinned", read_only=True)
    parts = serializers.SerializerMethodField()

    class Meta:
        model = Circular
        fields = ["id", "text", "parts", "confirmed", "created_at", "updated_at", "created_by_name",
                  "updated_by_name"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_parts(self, obj):
        return parse_message(obj.body)

    def validate_text(self, value):
        # the message as it came: its line breaks kept, each line trimmed
        value = "\n".join(clean_text(line) for line in _INVISIBLE.sub("", str(value)).splitlines()).strip()
        # the same complaint may be pressed again: each paste is a record of its own
        if not parse_message(value)["number"]:
            raise serializers.ValidationError(NOT_A_MESSAGE)
        return value

    def create(self, validated_data):
        validated_data["title"] = MARKER + parse_message(validated_data["body"])["number"]
        validated_data["pinned"] = False
        return super().create(validated_data)


EXPORT_COLUMNS = [
    ("serial", "م", 6, "serial"),
    ("number", "رقم الشكوى", 12, "text"),
    ("category", "نوع الشكوى", 24, "text"),
    ("address", "العنوان", 36, "long"),
    ("name", "المواطن", 24, "text"),
    ("phone", "رقم الجوال", 14, "text"),
    ("days", "مقدمة منذ (يوم)", 12, "number"),
    ("details", "إفادة المواطن", 50, "long"),
    ("status", "الحالة", 14, "text"),
    ("created_at", "تاريخ الإضافة", 18, "date"),
    ("created_by", "أضافها", 18, "user"),
]
STATUS_LABELS = {"pending": "بانتظار التأكيد", "confirmed": "تم التأكيد"}


class PressingComplaintViewSet(TrackedViewSet):
    model = Circular
    serializer_class = PressingComplaintSerializer
    permission_classes = [UrgentPermission]
    primary_name_field = "title"
    audit_entity_type = "pressingcomplaint"
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = super().get_queryset().filter(title__startswith=MARKER)
        if not text_param(self.request, "search"):
            qs = qs.order_by("-created_at", "-id")
        status_filter = text_param(self.request, "status")
        if status_filter in STATUS_LABELS:
            qs = qs.filter(pinned=status_filter == "confirmed")
        return qs

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        response.data["pending_count"] = pressing_queryset().filter(is_active=True, pinned=False).count()
        return response

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        """«تم التأكيد» (or back to waiting)."""
        record = self.get_object()
        confirmed = serializers.BooleanField().to_internal_value(request.data.get("confirmed", True))
        if record.pinned != confirmed:
            before = record.snapshot()
            record.pinned = confirmed
            record.updated_by = request.user
            record.save(update_fields=["pinned", "updated_by", "updated_at"])
            self.audit(AuditLog.Action.UPDATE, record, before=before, after=record.snapshot())
        return Response(self.get_serializer(record).data)

    @action(detail=False, methods=["get"])
    def export(self, request):
        """The filtered list (all pages) as a formatted Excel workbook, one column per part of the message."""
        records = []
        for record in self.get_queryset().order_by("created_at", "id"):
            parts = parse_message(record.body)
            records.append(SimpleNamespace(
                **parts, status=STATUS_LABELS["confirmed" if record.pinned else "pending"],
                created_at=record.created_at, created_by=record.created_by))
        status_filter = text_param(request, "status")
        filters = [f"الحالة: {STATUS_LABELS.get(status_filter, 'الكل')}"]
        search = text_param(request, "search")
        if search:
            filters.append(f"البحث: «{search[:100]}»")
        content = build_workbook(records, columns=EXPORT_COLUMNS, sheet_name="الشكاوى المستعجلة",
                                 title="سجل الشكاوى المستعجلة", filters=filters, viewer=request.user)
        return xlsx_response(content, "شكاوى_مستعجلة", "pressing_complaints")

