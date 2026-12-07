from django.shortcuts import get_object_or_404
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.utils import timezone
from rest_framework import status, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from teams.models import Team, TeamMembership
from .models import Meeting, MeetingParticipant
from .serializers import MeetingSerializer


def is_team_member(user, team):
    return TeamMembership.objects.filter(user=user, team=team).exists()


class MeetingListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        meetings = Meeting.objects.filter(
            team__memberships__user=request.user
        ).select_related("team", "host").distinct()
        return Response(MeetingSerializer(meetings, many=True).data)

    def post(self, request):
        team_id = request.data.get("team")
        title = str(request.data.get("title", "")).strip() or "Team meeting"
        if len(title) > 160:
            return Response({"title": ["Title cannot exceed 160 characters."]},
                            status=status.HTTP_400_BAD_REQUEST)
        team = get_object_or_404(Team, pk=team_id)
        if not is_team_member(request.user, team):
            return Response({"detail": "You are not a member of this team."},
                            status=status.HTTP_403_FORBIDDEN)
        scheduled_value = request.data.get("scheduled_at")
        if not scheduled_value:
            return Response({"scheduled_at": ["Choose a meeting date and time."]},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            scheduled_at = serializers.DateTimeField().run_validation(scheduled_value)
        except serializers.ValidationError as exc:
            return Response({"scheduled_at": exc.detail}, status=status.HTTP_400_BAD_REQUEST)
        if scheduled_at <= timezone.now():
            return Response({"scheduled_at": ["Meeting date and time must be in the future."]},
                            status=status.HTTP_400_BAD_REQUEST)
        meeting = Meeting.objects.create(
            team=team, title=title, host=request.user, scheduled_at=scheduled_at
        )
        MeetingParticipant.objects.update_or_create(
            meeting=meeting, user=request.user,
            defaults={"joined_at": timezone.now(), "left_at": None}
        )
        return Response(MeetingSerializer(meeting).data, status=status.HTTP_201_CREATED)


class MeetingDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_meeting(self, request, meeting_id):
        meeting = get_object_or_404(Meeting.objects.select_related("team", "host"), pk=meeting_id)
        if not is_team_member(request.user, meeting.team):
            return None
        return meeting

    def get(self, request, meeting_id):
        meeting = self.get_meeting(request, meeting_id)
        if meeting is None:
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)
        data = MeetingSerializer(meeting).data
        data["participants"] = [
            {"id": p.user_id, "username": p.user.username}
            for p in meeting.participants.filter(left_at__isnull=True).select_related("user")
        ]
        data["current_user_id"] = request.user.id
        return Response(data)

    def post(self, request, meeting_id):
        meeting = self.get_meeting(request, meeting_id)
        if meeting is None:
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)
        if meeting.status != "active":
            return Response({"detail": "This meeting has ended."}, status=status.HTTP_400_BAD_REQUEST)
        if meeting.scheduled_at and meeting.scheduled_at > timezone.now():
            return Response({"detail": "This meeting has not reached its scheduled time yet."},
                            status=status.HTTP_400_BAD_REQUEST)
        MeetingParticipant.objects.update_or_create(
            meeting=meeting, user=request.user,
            defaults={"joined_at": timezone.now(), "left_at": None}
        )
        return Response({"joined": True})

    def delete(self, request, meeting_id):
        meeting = self.get_meeting(request, meeting_id)
        if meeting is None:
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)
        if meeting.host_id != request.user.id:
            return Response({"detail": "Only the meeting host can end this meeting."},
                            status=status.HTTP_403_FORBIDDEN)
        meeting.status = "ended"
        meeting.ended_at = timezone.now()
        meeting.save(update_fields=["status", "ended_at"])
        meeting.participants.filter(left_at__isnull=True).update(left_at=timezone.now())
        async_to_sync(get_channel_layer().group_send)(
            f"meeting_{meeting.id}",
            {"type": "meeting.event", "payload": {"type": "meeting_ended"}},
        )
        return Response({"ended": True})


class LeaveMeetingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, meeting_id):
        meeting = get_object_or_404(Meeting, pk=meeting_id)
        if not is_team_member(request.user, meeting.team):
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)
        MeetingParticipant.objects.filter(
            meeting=meeting, user=request.user, left_at__isnull=True
        ).update(left_at=timezone.now())
        return Response({"left": True})
