from django.urls import path
from .views import MeetingDetailView, MeetingListCreateView, LeaveMeetingView

urlpatterns = [
    path("", MeetingListCreateView.as_view(), name="meeting-list-create"),
    path("<int:meeting_id>/", MeetingDetailView.as_view(), name="meeting-detail"),
    path("<int:meeting_id>/leave/", LeaveMeetingView.as_view(), name="meeting-leave"),
]
