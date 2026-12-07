from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import TaskViewSet, ExternalTaskAssignmentView, RespondExternalTaskAssignmentView

router = DefaultRouter()
router.register("", TaskViewSet, basename="task")
urlpatterns = [
    path("<int:task_id>/external-assignments/", ExternalTaskAssignmentView.as_view(), name="external-task-assignments"),
    path("external-assignments/<int:assignment_id>/respond/", RespondExternalTaskAssignmentView.as_view(), name="respond-external-task-assignment"),
] + router.urls
