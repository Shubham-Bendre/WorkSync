from rest_framework import serializers
from teams.models import Team, TeamMembership
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    team_name = serializers.CharField(source="team.name", read_only=True, allow_null=True)
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "name", "description", "owner", "owner_username", "team", "team_name",
            "can_manage", "status", "start_date", "deadline", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "owner_username", "team_name", "can_manage", "created_at", "updated_at"]
        extra_kwargs = {"team": {"required": False, "allow_null": True}}

    def get_can_manage(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def validate(self, attrs):
        request = self.context.get("request")
        team = attrs.get("team", getattr(self.instance, "team", None))
        if team and request and not TeamMembership.objects.filter(team=team, user=request.user).exists():
            raise serializers.ValidationError({"team": "You must be a member of this team to link it to a project."})

        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        deadline = attrs.get("deadline", getattr(self.instance, "deadline", None))
        if start_date and deadline and deadline < start_date:
            raise serializers.ValidationError({"deadline": "Deadline cannot be earlier than the start date."})
        return attrs
