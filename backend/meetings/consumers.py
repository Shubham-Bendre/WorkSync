import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from .models import Meeting, MeetingParticipant
from teams.models import TeamMembership


class MeetingConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.room_code = self.scope["url_route"]["kwargs"]["room_code"]
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close(code=4401)
            return
        meeting_data = await self.get_meeting_access()
        if not meeting_data:
            await self.close(code=4403)
            return
        self.meeting_id, self.host_id, self.meeting_status = meeting_data
        if self.meeting_status != "active":
            await self.close(code=4404)
            return
        self.group_name = f"meeting_{self.meeting_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        participants = await self.get_active_participants()
        await self.send_json({"type": "participants", "participants": participants})
        await self.channel_layer.group_send(self.group_name, {
            "type": "meeting.event",
            "payload": {"type": "participant_joined", "user": {"id": self.user.id, "username": self.user.username}},
            "exclude_user_id": self.user.id,
        })

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_send(self.group_name, {
                "type": "meeting.event",
                "payload": {"type": "participant_left", "user_id": self.user.id},
            })
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
            await self.mark_left()

    async def receive_json(self, content, **kwargs):
        allowed = {"offer", "answer", "ice-candidate", "presentation-started", "presentation-stopped"}
        message_type = content.get("type")
        if message_type not in allowed:
            return
        target = content.get("target_user_id")
        if message_type in {"offer", "answer", "ice-candidate"} and not await self.is_active_participant(target):
            return
        if message_type in {"presentation-started", "presentation-stopped"} and not await self.is_active_participant(self.user.id):
            return
        payload = {
            "type": message_type,
            "from_user_id": self.user.id,
            "from_username": self.user.username,
            "target_user_id": target,
            "data": content.get("data"),
        }
        await self.channel_layer.group_send(self.group_name, {
            "type": "meeting.event", "payload": payload,
        })

    async def meeting_event(self, event):
        payload = event["payload"]
        if payload.get("target_user_id") not in (None, self.user.id):
            return
        if event.get("exclude_user_id") == self.user.id:
            return
        await self.send_json(payload)

    @database_sync_to_async
    def get_meeting_access(self):
        meeting = Meeting.objects.filter(room_code=self.room_code).first()
        if not meeting:
            return None
        if not TeamMembership.objects.filter(team=meeting.team, user=self.user).exists():
            return None
        if not MeetingParticipant.objects.filter(
            meeting=meeting, user=self.user, left_at__isnull=True
        ).exists():
            return None
        return meeting.id, meeting.host_id, meeting.status

    @database_sync_to_async
    def get_active_participants(self):
        meeting = Meeting.objects.get(pk=self.meeting_id)
        return [
            {"id": p.user_id, "username": p.user.username}
            for p in meeting.participants.filter(left_at__isnull=True).select_related("user")
            if p.user_id != self.user.id
        ]

    @database_sync_to_async
    def is_active_participant(self, user_id):
        if not user_id:
            return False
        return MeetingParticipant.objects.filter(
            meeting_id=self.meeting_id, user_id=user_id, left_at__isnull=True
        ).exists()

    @database_sync_to_async
    def mark_left(self):
        MeetingParticipant.objects.filter(
            meeting_id=self.meeting_id, user=self.user, left_at__isnull=True
        ).update(left_at=timezone.now())
