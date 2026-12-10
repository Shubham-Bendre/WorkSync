from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, ValidationError
from django.contrib.auth import get_user_model
from django.utils import timezone
from resources.models import Notification
from rest_framework.permissions import IsAuthenticated

from .models import Task, TaskAssignment
from projects.models import TaskShare
from resources.models import ActivityLog
from .permissions import TaskAccessPermission
from .serializers import TaskSerializer, can_access_project, can_manage_task


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, TaskAccessPermission]

    def get_queryset(self):
        user = self.request.user
        queryset = Task.objects.filter(
            Q(project__owner=user) | Q(project__team__memberships__user=user) |
            Q(external_assignments__user=user, external_assignments__status__in=["pending", "accepted"]) |
            Q(project_shares__target_project__owner=user) |
            Q(project_shares__target_project__team__memberships__user=user)
        ).select_related(
            "project", "project__owner", "project__team", "assigned_to", "created_by"
        ).distinct()

        params = self.request.query_params
        project_id = params.get("project")
        status_value = params.get("status")
        priority = params.get("priority")
        assignee = params.get("assignee")
        search = params.get("search")
        if project_id:
            queryset = queryset.filter(Q(project_id=project_id) | Q(project_shares__target_project_id=project_id))
        if status_value:
            queryset = queryset.filter(status=status_value)
        if priority:
            queryset = queryset.filter(priority=priority)
        if assignee:
            queryset = queryset.filter(assigned_to_id=assignee)
        if params.get("mine", "").lower() in ("1", "true", "yes"):
            queryset = queryset.filter(Q(assigned_to=user) | Q(external_assignments__user=user, external_assignments__status__in=["pending", "accepted"]))
        if params.get("overdue", "").lower() in ("1", "true", "yes"):
            queryset = queryset.filter(due_date__lt=timezone.localdate()).exclude(status="done")
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(description__icontains=search) | Q(project__name__icontains=search) | Q(resource_url__icontains=search))
        return queryset

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def perform_create(self, serializer):
        project = serializer.validated_data["project"]
        if not can_access_project(self.request.user, project):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You do not have access to this project.")
        task = serializer.save(created_by=self.request.user)
        ActivityLog.objects.create(actor=self.request.user, action="created a task", description=f"Created task: {task.title}", project=task.project, task=task)

    def perform_update(self, serializer):
        previous = self.get_object()
        old_status = previous.status
        task = serializer.save()
        if old_status != task.status:
            labels = dict(Task.STATUS)
            description = f"Moved {task.title} from {labels[old_status]} to {labels[task.status]}"
            action = "updated task status"
        else:
            description = f"Updated task: {task.title}"
            action = "updated a task"
        ActivityLog.objects.create(actor=self.request.user, action=action, description=description, project=task.project, task=task)

    def perform_destroy(self, instance):
        ActivityLog.objects.create(actor=self.request.user, action="deleted a task", description=f"Deleted task: {instance.title}", project=instance.project)
        instance.delete()


class ExternalTaskAssignmentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, task_id):
        task = Task.objects.filter(pk=task_id).first()
        if not task:
            return Response({"detail": "Task not found."}, status=404)
        if not can_manage_task(request.user, task):
            raise PermissionDenied("Only the project owner or task manager can view external assignments.")
        return Response([{"id": a.id, "user_id": a.user_id, "username": a.user.username, "name": a.user.get_full_name().strip() or a.user.username, "status": a.status} for a in task.external_assignments.select_related("user")])

    def post(self, request, task_id):
        task = Task.objects.filter(pk=task_id).select_related("project").first()
        if not task:
            return Response({"detail": "Task not found."}, status=404)
        if not can_manage_task(request.user, task):
            raise PermissionDenied("Only the project owner or task manager can assign external contributors.")
        identifier = str(request.data.get("identifier", "")).strip()
        if not identifier:
            raise ValidationError({"identifier": "Enter a username or email address."})
        User = get_user_model()
        from django.db.models import Q
        user = User.objects.filter(Q(username__iexact=identifier) | Q(email__iexact=identifier)).exclude(pk=request.user.pk).first()
        if not user:
            raise ValidationError({"identifier": "No WorkSync account was found with that username or email."})
        if task.project.team_id and task.project.team.memberships.filter(user=user).exists():
            raise ValidationError({"identifier": "This person is already a project member. Assign them through the regular task assignee field."})
        assignment, created = TaskAssignment.objects.get_or_create(task=task, user=user, defaults={"assigned_by": request.user})
        if not created and assignment.status != "rejected":
            raise ValidationError({"identifier": "This person already has an active or pending assignment for this task."})
        if not created:
            assignment.status = "pending"; assignment.assigned_by = request.user; assignment.responded_at = None; assignment.save()
        Notification.objects.create(recipient=user, actor=request.user, message=f"{request.user.username} assigned you a task: {task.title}", link=f"/tasks?external={assignment.id}")
        ActivityLog.objects.create(actor=request.user, action="assigned an external contributor", description=f"Assigned {user.username} to {task.title}", project=task.project, task=task)
        return Response({"id": assignment.id, "user_id": user.id, "username": user.username, "status": assignment.status}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class RespondExternalTaskAssignmentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, assignment_id):
        assignment = TaskAssignment.objects.select_related("task", "task__project").filter(pk=assignment_id, user=request.user).first()
        if not assignment:
            return Response({"detail": "Assignment not found."}, status=404)
        decision = request.data.get("decision")
        if decision not in ("accepted", "rejected"):
            raise ValidationError({"decision": "Choose accepted or rejected."})
        if assignment.status != "pending":
            raise ValidationError({"detail": "This assignment has already been answered."})
        assignment.status = decision; assignment.responded_at = timezone.now(); assignment.save(update_fields=["status", "responded_at"])
        Notification.objects.create(recipient=assignment.assigned_by, actor=request.user, message=f"{request.user.username} {decision} the task assignment: {assignment.task.title}", link="/tasks")
        ActivityLog.objects.create(actor=request.user, action=f"{decision} an external task assignment", description=f"{request.user.username} {decision} {assignment.task.title}", project=assignment.task.project, task=assignment.task)
        return Response({"id": assignment.id, "status": assignment.status})
