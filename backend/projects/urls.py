from rest_framework.routers import DefaultRouter
from .views import ProjectViewSet

router = DefaultRouter()
router.register("", ProjectViewSet, basename="project")

urlpatterns = router.urls

from django.urls import path
from .sharing_views import ProjectMergeView, ProjectShareView, ProjectUnshareView

urlpatterns += [
    path("<int:project_id>/merge/", ProjectMergeView.as_view(), name="project-merge"),
    path("<int:project_id>/shares/", ProjectShareView.as_view(), name="project-shares"),
    path("<int:project_id>/shares/<str:item_type>/<int:share_id>/", ProjectUnshareView.as_view(), name="project-unshare"),
]
