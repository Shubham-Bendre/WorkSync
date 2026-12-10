from django.db.models import Q, Count
from django.utils import timezone
from rest_framework import viewsets, generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, BasePermission
from rest_framework.response import Response
from projects.models import Project
from tasks.models import Task
from teams.models import TeamMembership
from .models import Resource, ActivityLog, Notification
from projects.models import ResourceShare
from projects.sharing import can_manage_project
from .serializers import ResourceSerializer, ActivityLogSerializer, NotificationSerializer

def visible_projects(user):
    return Project.objects.filter(Q(owner=user) | Q(team__memberships__user=user)).distinct()

class ResourcePermission(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return obj.added_by_id == request.user.id or bool(obj.project_id and can_manage_project(request.user, obj.project))


class ResourceViewSet(viewsets.ModelViewSet):
    serializer_class = ResourceSerializer
    permission_classes = [IsAuthenticated, ResourcePermission]
    def get_queryset(self):
        projects = visible_projects(self.request.user)
        return Resource.objects.filter(Q(project__in=projects) | Q(task__project__in=projects) | Q(project_shares__target_project__in=projects)).select_related("project", "task", "added_by").distinct()
    def perform_create(self, serializer):
        obj = serializer.save(added_by=self.request.user)
        ActivityLog.objects.create(actor=self.request.user, action="shared a resource", description=f"Shared {obj.title}", project=obj.project, task=obj.task)
        if obj.project and obj.project.owner_id != self.request.user.id:
            Notification.objects.create(recipient=obj.project.owner, actor=self.request.user, message=f"{self.request.user.username} shared a resource: {obj.title}", link="/resources")
    def perform_update(self, serializer):
        if serializer.instance.is_task_link:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("This resource is synced from its task. Edit the Resource URL on the task instead.")
        obj = serializer.save()
        ActivityLog.objects.create(actor=self.request.user, action="updated a resource", description=f"Updated resource: {obj.title}", project=obj.project, task=obj.task)
    def perform_destroy(self, instance):
        if instance.is_task_link:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("This resource is synced from its task. Remove the Resource URL on the task instead.")
        if instance.added_by_id != self.request.user.id and (not instance.project or not can_manage_project(self.request.user, instance.project)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You cannot delete this resource.")
        ActivityLog.objects.create(actor=self.request.user, action="deleted a resource", description=f"Deleted resource: {instance.title}", project=instance.project)
        instance.delete()

class ActivityList(generics.ListAPIView):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        projects = visible_projects(self.request.user)
        return ActivityLog.objects.filter(Q(project__in=projects) | Q(project__isnull=True, actor=self.request.user)).select_related("actor")[:100]

class NotificationList(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, pk):
    updated = Notification.objects.filter(pk=pk, recipient=request.user).update(is_read=True)
    if not updated:
        return Response({"detail": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response({"status": "read"})

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def analytics(request):
    projects = visible_projects(request.user)
    tasks = Task.objects.filter(project__in=projects)
    today = timezone.localdate()
    total = tasks.count()
    completed = tasks.filter(status="done").count()
    overdue = tasks.filter(due_date__lt=today).exclude(status="done").count()
    status_counts = list(tasks.values("status").annotate(count=Count("id")).order_by("status"))
    priority_counts = list(tasks.values("priority").annotate(count=Count("id")).order_by("priority"))
    workload = list(tasks.filter(assigned_to__isnull=False).values("assigned_to__username").annotate(count=Count("id")).order_by("-count")[:10])
    return Response({
        "projects_total": projects.count(),
        "projects_active": projects.filter(status="active").count(),
        "tasks_total": total, "tasks_completed": completed,
        "tasks_pending": tasks.exclude(status="done").count(), "tasks_overdue": overdue,
        "completion_rate": round((completed / total) * 100) if total else 0,
        "status_breakdown": status_counts, "priority_breakdown": priority_counts,
        "workload": [{"username": x["assigned_to__username"], "count": x["count"]} for x in workload],
    })
