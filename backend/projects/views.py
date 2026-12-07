from django.db.models import Q
from rest_framework import viewsets
from rest_framework.permissions import BasePermission, IsAuthenticated, SAFE_METHODS

from .models import Project
from .serializers import ProjectSerializer
from resources.models import ActivityLog


class ProjectAccessPermission(BasePermission):
    message = "Only the project owner can modify this project."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.owner_id == request.user.id


class ProjectViewSet(viewsets.ModelViewSet):
    """Project owners manage projects; linked team members can view them."""
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated, ProjectAccessPermission]

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(
            Q(owner=user) | Q(team__memberships__user=user)
        ).select_related("owner", "team").distinct()

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def perform_create(self, serializer):
        project = serializer.save(owner=self.request.user)
        ActivityLog.objects.create(actor=self.request.user, action="created a project", description=f"Created project: {project.name}", project=project)

    def perform_update(self, serializer):
        project = serializer.save()
        ActivityLog.objects.create(actor=self.request.user, action="updated a project", description=f"Updated project: {project.name}", project=project)

    def perform_destroy(self, instance):
        ActivityLog.objects.create(actor=self.request.user, action="deleted a project", description=f"Deleted project: {instance.name}")
        instance.delete()
