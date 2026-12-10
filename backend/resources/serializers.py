from rest_framework import serializers
from .models import Resource, ActivityLog, Notification
from projects.sharing import can_manage_project

class ResourceSerializer(serializers.ModelSerializer):
    added_by_username = serializers.CharField(source="added_by.username", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True, allow_null=True)
    task_title = serializers.CharField(source="task.title", read_only=True, allow_null=True)
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = ["id", "title", "url", "resource_type", "project", "project_name", "task", "task_title",
                  "added_by", "added_by_username", "is_task_link", "created_at", "updated_at", "can_manage"]
        read_only_fields = ["id", "added_by", "added_by_username", "is_task_link", "project_name", "task_title", "created_at", "updated_at", "can_manage"]

    def get_can_manage(self, obj):
        return obj.added_by_id == self.context["request"].user.id or bool(obj.project_id and can_manage_project(self.context["request"].user, obj.project))

    def validate(self, attrs):
        project = attrs.get("project", self.instance.project if self.instance else None)
        task = attrs.get("task", self.instance.task if self.instance else None)
        user = self.context["request"].user
        if not project and not task:
            raise serializers.ValidationError("Attach the resource to a project or task.")
        if task:
            project = task.project
            attrs["project"] = project
        if project and not (project.owner_id == user.id or project.team_id and project.team.memberships.filter(user=user).exists()):
            raise serializers.ValidationError({"project": "You do not have access to this project."})
        return attrs

class ActivityLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.username", read_only=True)
    class Meta:
        model = ActivityLog
        fields = ["id", "actor_name", "action", "description", "project", "task", "created_at"]

class NotificationSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.username", read_only=True)
    class Meta:
        model = Notification
        fields = ["id", "actor_name", "message", "link", "is_read", "created_at"]
