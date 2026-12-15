from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import (ChangePasswordView, LoginView, LogoutView, MeView, PermissionCatalogView,
                                 ProfileView, UserViewSet)
from apps.accounts.avatars import AvatarImageView, MyAvatarView, UserAvatarView
from apps.audit.views import AuditLogViewSet
from apps.common.home import HomeView
from apps.complaints.report_views import DailyReportView
from apps.complaints.urgent_views import UrgentComplaintViewSet
from apps.complaints.pressing import PressingComplaintViewSet
from apps.complaints.views import ComplaintViewSet
from apps.devpanel.views import ContentItemView, ContentView, OtpRequestView, OtpVerifyView
from apps.locations.views import CircularViewSet, CommitteeRepViewSet, LocationViewSet, StreetNameViewSet
from apps.water.views import NeighborhoodViewSet, WaterZoneViewSet
from apps.complaints.points_api import ComplaintPointViewSet
from apps.locations.building_lookup import FindBuildingView
from apps.water.shapes_api import WaterShapeViewSet, WaterSupplyViewSet
from apps.water.table_api import DistributionGroupViewSet

router = DefaultRouter()
router.register("locations", LocationViewSet, basename="location")
router.register("streets", StreetNameViewSet, basename="street")
router.register("committees", CommitteeRepViewSet, basename="committee")
router.register("circulars", CircularViewSet, basename="circular")
router.register("neighborhoods", NeighborhoodViewSet, basename="neighborhood")
router.register("water-zones", WaterZoneViewSet, basename="water-zone")
router.register("water-table", DistributionGroupViewSet, basename="water-table")
router.register("water-shapes", WaterShapeViewSet, basename="water-shape")
router.register("water-supplies", WaterSupplyViewSet, basename="water-supply")
router.register("complaint-points", ComplaintPointViewSet, basename="complaint-point")
router.register("complaints", ComplaintViewSet, basename="complaint")
router.register("urgent-complaints", UrgentComplaintViewSet, basename="urgent-complaint")
router.register("pressing-complaints", PressingComplaintViewSet, basename="pressing-complaint")
router.register("users", UserViewSet, basename="user")
router.register("audit-logs", AuditLogViewSet, basename="auditlog")

urlpatterns = [
    path("api/auth/login/", LoginView.as_view(), name="auth-login"),
    path("api/auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("api/auth/me/", MeView.as_view(), name="auth-me"),
    path("api/auth/permissions/", PermissionCatalogView.as_view(), name="auth-permissions"),
    path("api/auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("api/auth/profile/", ProfileView.as_view(), name="auth-profile"),
    path("api/auth/avatar/", MyAvatarView.as_view(), name="auth-avatar"),
    path("api/users/<int:pk>/avatar/", UserAvatarView.as_view(), name="user-avatar"),
    path("api/avatars/<int:pk>/", AvatarImageView.as_view(), name="avatar-image"),
    path("api/daily-report/", DailyReportView.as_view(), name="daily-report"),
    path("api/home/", HomeView.as_view(), name="home"),
    path("api/content/", ContentView.as_view(), name="content"),
    path("api/dev/otp/request/", OtpRequestView.as_view(), name="dev-otp-request"),
    path("api/dev/otp/verify/", OtpVerifyView.as_view(), name="dev-otp-verify"),
    path("api/dev/content/<str:key>/", ContentItemView.as_view(), name="dev-content"),
    path("api/locations/find-building/", FindBuildingView.as_view(), name="find-building"),
    path("api/", include(router.urls)),
    path("django-admin/", admin.site.urls),
]
