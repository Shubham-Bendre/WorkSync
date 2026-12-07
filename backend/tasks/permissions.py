from rest_framework.permissions import BasePermission, SAFE_METHODS
from .serializers import can_access_project, can_manage_task


class TaskAccessPermission(BasePermission):
    message = "You do not have permission to perform this task action."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return can_access_project(request.user, obj.project) or obj.external_assignments.filter(user=request.user, status__in=["pending", "accepted"]).exists()
        if request.method == "DELETE":
            return can_manage_task(request.user, obj)
        if can_manage_task(request.user, obj):
            return True
        if (obj.assigned_to_id == request.user.id or obj.external_assignments.filter(user=request.user, status="accepted").exists()) and request.method in ("PATCH", "PUT"):
            return set(request.data.keys()).issubset({"status"}) and "status" in request.data
        return False
