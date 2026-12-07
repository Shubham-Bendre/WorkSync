from rest_framework import serializers
from .models import Meeting


class MeetingSerializer(serializers.ModelSerializer):
    team_name = serializers.CharField(source="team.name", read_only=True)
    host_name = serializers.CharField(source="host.username", read_only=True)
    participant_count = serializers.SerializerMethodField()

    class Meta:
        model = Meeting
        fields = ["id", "title", "room_code", "team", "team_name", "host", "host_name",
                  "status", "scheduled_at", "created_at", "ended_at", "participant_count"]
        read_only_fields = ["id", "room_code", "host", "status", "created_at", "ended_at"]

    def get_participant_count(self, obj):
        return obj.participants.filter(left_at__isnull=True).count()
