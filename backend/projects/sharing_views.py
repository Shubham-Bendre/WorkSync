from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework import status
from .models import Project, ProjectConnection, TaskShare, ResourceShare
from .sharing import can_manage_project, can_share_item
from tasks.models import Task
from resources.models import Resource, ActivityLog, Notification


def accessible_project(user, project_id):
    return Project.objects.filter(Q(owner=user) | Q(team__memberships__user=user), pk=project_id).distinct().first()


def linked(project_a, project_b):
    low, high = sorted([project_a.id, project_b.id])
    return ProjectConnection.objects.filter(project_a_id=low, project_b_id=high).exists()


class ProjectMergeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, project_id):
        source = accessible_project(request.user, project_id)
        target = accessible_project(request.user, request.data.get("target_project_id"))
        if not source or not target:
            raise ValidationError({"target_project_id": "Choose two projects you can access."})
        if source.id == target.id:
            raise ValidationError({"target_project_id": "A project cannot be linked to itself."})
        if not can_manage_project(request.user, source) or not can_manage_project(request.user, target):
            raise PermissionDenied("Only the project creator/owner or a project admin can connect both projects.")
        low, high = sorted([source, target], key=lambda p: p.id)
        connection, created = ProjectConnection.objects.get_or_create(
            project_a=low, project_b=high, defaults={"created_by": request.user}
        )
        if created:
            ActivityLog.objects.create(actor=request.user, action="connected projects", description=f"Connected {source.name} with {target.name}", project=source)
            Notification.objects.create(recipient=target.owner, actor=request.user, message=f"{source.name} was connected with {target.name}", link="/projects")
        return Response({"connected": True, "created": created, "project_a": low.id, "project_b": high.id}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class ProjectShareView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, project_id):
        source = accessible_project(request.user, project_id)
        if not source:
            raise ValidationError({"project": "Project not found or inaccessible."})
        target = accessible_project(request.user, request.data.get("target_project_id"))
        if not target or not linked(source, target):
            raise ValidationError({"target_project_id": "Connect these projects before sharing items."})
        item_type = request.data.get("item_type")
        item_id = request.data.get("item_id")
        if item_type == "task":
            item = Task.objects.filter(pk=item_id, project=source).first()
            if not item:
                raise ValidationError({"item_id": "Task does not belong to the source project."})
            if not can_share_item(request.user, item, source):
                raise PermissionDenied("Only the task creator or a project owner/admin can share this task.")
            share, created = TaskShare.objects.get_or_create(task=item, target_project=target, defaults={"shared_by": request.user})
            title = item.title
            recipient = target.owner
        elif item_type == "resource":
            item = Resource.objects.filter(pk=item_id).filter(Q(project=source) | Q(task__project=source)).first()
            if not item:
                raise ValidationError({"item_id": "Resource does not belong to the source project."})
            if not can_share_item(request.user, item, source):
                raise PermissionDenied("Only the resource creator or a project owner/admin can share this resource.")
            share, created = ResourceShare.objects.get_or_create(resource=item, target_project=target, defaults={"shared_by": request.user})
            title = item.title
            recipient = target.owner
        else:
            raise ValidationError({"item_type": "Choose task or resource."})
        if created:
            ActivityLog.objects.create(actor=request.user, action=f"shared a {item_type}", description=f"Shared {title} with {target.name}", project=source, task=item if item_type == "task" else item.task)
            Notification.objects.create(recipient=recipient, actor=request.user, message=f"{request.user.username} shared {title} with {target.name}", link="/projects")
        return Response({"id": share.id, "item_type": item_type, "item_id": item.id, "target_project_id": target.id, "created": created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def get(self, request, project_id):
        project = accessible_project(request.user, project_id)
        if not project:
            return Response({"detail": "Project not found."}, status=404)
        task_shares = TaskShare.objects.filter(task__project=project).select_related("task", "target_project")
        resource_shares = ResourceShare.objects.filter(Q(resource__project=project) | Q(resource__task__project=project)).select_related("resource", "target_project")
        return Response({
            "tasks": [{"id": s.id, "item_id": s.task_id, "title": s.task.title, "target_project_id": s.target_project_id, "target_project_name": s.target_project.name} for s in task_shares],
            "resources": [{"id": s.id, "item_id": s.resource_id, "title": s.resource.title, "target_project_id": s.target_project_id, "target_project_name": s.target_project.name} for s in resource_shares],
        })


class ProjectUnshareView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, project_id, item_type, share_id):
        source = accessible_project(request.user, project_id)
        if not source:
            return Response({"detail": "Project not found."}, status=404)
        if item_type == "task":
            share = TaskShare.objects.filter(pk=share_id, task__project=source).select_related("task").first()
            item = share.task if share else None
        elif item_type == "resource":
            share = ResourceShare.objects.filter(pk=share_id).filter(Q(resource__project=source) | Q(resource__task__project=source)).select_related("resource").first()
            item = share.resource if share else None
        else:
            raise ValidationError({"item_type": "Choose task or resource."})
        if not share:
            return Response({"detail": "Share not found."}, status=404)
        if not can_share_item(request.user, item, source):
            raise PermissionDenied("Only the item creator or a project owner/admin can revoke sharing.")
        share.delete()
        ActivityLog.objects.create(actor=request.user, action=f"revoked shared {item_type}", description=f"Removed shared access to {item.title}", project=source)
        return Response(status=status.HTTP_204_NO_CONTENT)
