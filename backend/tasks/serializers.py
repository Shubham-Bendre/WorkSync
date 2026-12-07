from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from projects.models import Project
from teams.models import TeamMembership
from .models import Task, TaskAssignment

User = get_user_model()


def can_access_project(user, project):
    if not user or not user.is_authenticated:
        return False
    if project.owner_id == user.id:
        return True
    return bool(project.team_id and TeamMembership.objects.filter(team_id=project.team_id, user=user).exists())


def can_manage_task(user, task):
    if not user or not user.is_authenticated:
        return False
    if task.project.owner_id == user.id or task.created_by_id == user.id:
        return True
    if task.project.team_id:
        return TeamMembership.objects.filter(
            team_id=task.project.team_id, user=user, role__in=["owner", "admin"]
        ).exists()
    return False


class TaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    project_owner_id = serializers.IntegerField(source="project.owner_id", read_only=True)
    team_id = serializers.IntegerField(source="project.team_id", read_only=True, allow_null=True)
    team_name = serializers.CharField(source="project.team.name", read_only=True, allow_null=True)
    assigned_to_username = serializers.CharField(source="assigned_to.username", read_only=True, allow_null=True)
    assigned_to_name = serializers.SerializerMethodField()
    created_by_username = serializers.CharField(source="created_by.username", read_only=True)
    can_manage = serializers.SerializerMethodField()
    can_update_status = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()
    external_assignments = serializers.SerializerMethodField()
    my_external_assignment = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            "id", "title", "description", "project", "project_name", "project_owner_id",
            "team_id", "team_name", "assigned_to", "assigned_to_username", "assigned_to_name",
            "created_by", "created_by_username", "status", "priority", "due_date", "resource_url",
            "created_at", "updated_at", "can_manage", "can_update_status", "is_overdue", "external_assignments", "my_external_assignment",
        ]
        read_only_fields = [
            "id", "created_by", "created_by_username", "project_name", "project_owner_id",
            "team_id", "team_name", "assigned_to_username", "assigned_to_name", "created_at",
            "updated_at", "can_manage", "can_update_status", "is_overdue",
        ]

    def get_assigned_to_name(self, obj):
        if not obj.assigned_to:
            return None
        full_name = obj.assigned_to.get_full_name().strip()
        return full_name or obj.assigned_to.username

    def get_can_manage(self, obj):
        request = self.context.get("request")
        return bool(request and can_manage_task(request.user, obj))

    def get_can_update_status(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and (
            can_manage_task(request.user, obj) or obj.assigned_to_id == request.user.id or
            obj.external_assignments.filter(user=request.user, status="accepted").exists()
        ))

    def get_my_external_assignment(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        assignment = obj.external_assignments.filter(user=request.user).first()
        if not assignment:
            return None
        return {"id": assignment.id, "status": assignment.status}

    def get_external_assignments(self, obj):
        request = self.context.get("request")
        if not request or not can_manage_task(request.user, obj):
            return []
        return [{"id": a.id, "user_id": a.user_id, "username": a.user.username,
                 "name": a.user.get_full_name().strip() or a.user.username,
                 "status": a.status, "created_at": a.created_at}
                for a in obj.external_assignments.select_related("user").all()]

    def get_is_overdue(self, obj):
        return bool(obj.due_date and obj.due_date < timezone.localdate() and obj.status != "done")

    def validate_due_date(self, due_date):
        if due_date and due_date < timezone.localdate():
            raise serializers.ValidationError("Due date cannot be earlier than today.")
        return due_date

    def validate_project(self, project):
        request = self.context.get("request")
        if request and not can_access_project(request.user, project):
            raise serializers.ValidationError("You do not have access to this project.")
        return project

    def validate(self, attrs):
        request = self.context.get("request")
        requested_status = attrs.get("status")
        if self.instance is None:
            if requested_status not in (None, "todo"):
                raise serializers.ValidationError({"status": "New tasks must start in To Do."})
        elif requested_status and requested_status != self.instance.status:
            order = ["todo", "in_progress", "review", "done"]
            current_index = order.index(self.instance.status)
            next_index = order.index(requested_status)
            if abs(next_index - current_index) != 1:
                raise serializers.ValidationError({"status": "Tasks must follow the workflow in order: To Do → In Progress → In Review → Completed. You can only move one stage at a time."})
        project = attrs.get("project", self.instance.project if self.instance else None)
        assignee = attrs.get("assigned_to", self.instance.assigned_to if self.instance else None)

        if assignee and project:
            if project.team_id:
                is_member = TeamMembership.objects.filter(team_id=project.team_id, user=assignee).exists()
                if not is_member:
                    raise serializers.ValidationError({"assigned_to": "The regular assignee must be a member of the project's team. Use external task assignment for one-off contributors."})
            elif assignee.id != project.owner_id:
                raise serializers.ValidationError({"assigned_to": "Link this project to a team before assigning regular project members."})

        return attrs
