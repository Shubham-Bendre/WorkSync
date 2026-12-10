from django.contrib import admin
from .models import Project, ProjectConnection, TaskShare, ResourceShare


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "team", "status", "start_date", "deadline", "created_at")
    list_filter = ("status", "team", "created_at")
    search_fields = ("name", "description", "owner__username", "team__name")

admin.site.register(ProjectConnection)
admin.site.register(TaskShare)
admin.site.register(ResourceShare)
