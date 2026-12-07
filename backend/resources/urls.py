from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ResourceViewSet, ActivityList, NotificationList, mark_notification_read, analytics

router = DefaultRouter()
router.register("", ResourceViewSet, basename="resource")

urlpatterns = [
    path("analytics/", analytics, name="analytics"),
    path("activity/", ActivityList.as_view(), name="activity"),
    path("notifications/", NotificationList.as_view(), name="notifications"),
    path("notifications/<int:pk>/read/", mark_notification_read, name="notification-read"),
    path("", include(router.urls)),
]
