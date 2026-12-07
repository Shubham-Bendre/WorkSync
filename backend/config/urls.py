from django.contrib import admin
from django.urls import include, path
from core_views import health_check, csrf_bootstrap

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health"),
    path("api/csrf/", csrf_bootstrap, name="csrf"),
    path("api/auth/", include("accounts.urls")),
    path("api/projects/", include("projects.urls")),
    path("api/teams/", include("teams.urls")),
    path("api/tasks/", include("tasks.urls")),
    path("api/resources/", include("resources.urls")),
    path("api/meetings/", include("meetings.urls")),
]
