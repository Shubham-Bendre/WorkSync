import uuid
from django.conf import settings
from django.db import models
from django.utils import timezone


class Meeting(models.Model):
    STATUS = [("active", "Active"), ("ended", "Ended")]
    team = models.ForeignKey("teams.Team", on_delete=models.CASCADE, related_name="meetings")
    title = models.CharField(max_length=160)
    room_code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    host = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="hosted_meetings")
    status = models.CharField(max_length=12, choices=STATUS, default="active")
    scheduled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.room_code})"


class MeetingParticipant(models.Model):
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name="participants")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="meeting_participations")
    joined_at = models.DateTimeField(default=timezone.now)
    left_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["meeting", "user"], name="unique_meeting_participant")]

    def __str__(self):
        return f"{self.user} in {self.meeting}"
