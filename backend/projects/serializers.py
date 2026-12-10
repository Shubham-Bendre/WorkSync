from rest_framework import serializers
from django.db.models import Q
from teams.models import Team, TeamMembership
from .models import Project, ProjectConnection


class ProjectSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    team_name = serializers.CharField(source="team.name", read_only=True, allow_null=True)
    can_manage = serializers.SerializerMethodField()
    connected_projects = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "name", "description", "owner", "owner_username", "team", "team_name",
            "can_manage", "connected_projects", "status", "start_date", "deadline", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "owner_username", "team_name", "can_manage", "connected_projects", "created_at", "updated_at"]
        extra_kwargs = {"team": {"required": False, "allow_null": True}}

    def get_can_manage(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def get_connected_projects(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return []
        links = ProjectConnection.objects.filter(Q(project_a=obj) | Q(project_b=obj)).select_related("project_a", "project_b")
        connected = []
        for link in links:
            other = link.project_b if link.project_a_id == obj.id else link.project_a
            connected.append({"id": other.id, "name": other.name})
        return connected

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
