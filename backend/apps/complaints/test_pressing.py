import io

import openpyxl
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.locations.models import Circular

from .pressing import parse_message

URL = "/api/pressing-complaints/"
MESSAGE = """شكوى رقم/64453
صرف صحي - مصافي مياه امطار
ش 10 - عماره حسان - شرق المسجد 200م.
المواطن/ أحمد محمد سالم
رقم الجوال: 0599000101

مقدمة منذ: 8 يوم
*أفاد المواطن بانسداد المصافي ,ويناشد بضرورة التدخل العاجل* .
مركز خدمات الجمهور
بلدية غزة"""


class PressingComplaintTests(APITestCase):
    def setUp(self):
        self.editor = User.objects.create_user("ed", password="pass1234", role=User.Role.EDITOR)
        self.viewer = User.objects.create_user("vw", password="pass1234", role=User.Role.VIEWER)
        self.client.force_authenticate(self.editor)

    def add(self, text=MESSAGE):
        return self.client.post(URL, {"text": text}, format="json")

    def test_reads_every_part_of_the_message(self):
        self.assertEqual(parse_message(MESSAGE), {
            "number": "64453", "category": "صرف صحي - مصافي مياه امطار",
            "address": "ش 10 - عماره حسان - شرق المسجد 200م.", "name": "أحمد محمد سالم",
            "phone": "0599000101", "days": 8,
            "details": "أفاد المواطن بانسداد المصافي ,ويناشد بضرورة التدخل العاجل",
        })

    def test_paste_keeps_the_text_and_waits_for_confirmation(self):
        res = self.add("‏" + MESSAGE.replace("64453", "٦٤٤٥٣"))
        self.assertEqual(res.status_code, 201, res.data)
        self.assertFalse(res.data["confirmed"])
        self.assertEqual(res.data["parts"]["number"], "64453")
        self.assertTrue(res.data["text"].startswith("شكوى رقم/٦٤٤٥٣"))  # the text as it came
        self.assertEqual(self.client.get(URL).data["pending_count"], 1)
        # the same complaint pressed again is a new record; another text is refused
        self.assertEqual(self.add().status_code, 201)
        self.assertEqual(self.client.get(URL).data["pending_count"], 2)
        self.assertEqual(self.add("مرحبا").status_code, 400)

    def test_kept_with_the_circulars_but_never_shown_there(self):
        before = Circular.objects.count()
        self.add()
        self.assertEqual(Circular.objects.count(), before + 1)  # one table
        self.client.force_authenticate(User.objects.create_user("ad", password="pass1234", role=User.Role.ADMIN))
        circulars = self.client.get("/api/circulars/", {"page_size": 100}).data["results"]
        self.assertFalse([c for c in circulars if "64453" in c["title"]])
        home = self.client.get("/api/home/").data
        self.assertFalse([c for c in home.get("circulars", []) if "64453" in c["title"]])
        self.assertEqual(len(self.client.get(URL).data["results"]), 1)

    def test_confirm_filter_search_and_delete(self):
        pk = self.add().data["id"]
        other = self.add(MESSAGE.replace("64453", "70001").replace("مصافي", "طفح")).data["id"]
        res = self.client.post(f"{URL}{pk}/confirm/", {"confirmed": True}, format="json")
        self.assertTrue(res.data["confirmed"])
        self.assertEqual([r["id"] for r in self.client.get(URL, {"status": "confirmed"}).data["results"]], [pk])
        self.assertEqual([r["id"] for r in self.client.get(URL, {"status": "pending"}).data["results"]], [other])
        self.assertEqual([r["id"] for r in self.client.get(URL, {"search": "70001"}).data["results"]], [other])
        self.assertFalse(self.client.post(f"{URL}{pk}/confirm/", {"confirmed": False}, format="json").data["confirmed"])
        self.assertTrue(AuditLog.objects.filter(entity_type="pressingcomplaint").exists())
        self.assertEqual(self.client.delete(f"{URL}{pk}/").status_code, 204)
        self.assertEqual(len(self.client.get(URL).data["results"]), 1)

    def test_excel_has_a_column_per_part(self):
        self.add()
        res = self.client.get(f"{URL}export/")
        self.assertEqual(res.status_code, 200)
        ws = openpyxl.load_workbook(io.BytesIO(res.content)).active
        header = [c.value for c in ws[3]]
        row = dict(zip(header, (c.value for c in ws[4])))
        self.assertEqual((row["رقم الشكوى"], row["المواطن"], row["رقم الجوال"], row["مقدمة منذ (يوم)"], row["الحالة"]),
                         ("64453", "أحمد محمد سالم", "0599000101", 8, "بانتظار التأكيد"))

    def test_uses_the_urgent_complaints_rights(self):
        self.client.force_authenticate(self.viewer)  # a viewer has no «الشكاوى العاجلة» rights by default
        self.assertEqual(self.client.get(URL).status_code, 403)
        self.assertEqual(self.add().status_code, 403)
        self.client.logout()
        self.assertEqual(self.client.get(URL).status_code, 403)
