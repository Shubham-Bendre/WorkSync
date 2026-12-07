from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

class Resource(models.Model):
    TYPES = [
        ("general", "General"),
        ("github", "GitHub repository"),
        ("figma", "Figma design"),
        ("drive", "Google Drive"),
        ("notion", "Notion page"),
        ("document", "Documentation"),
    ]
    title = models.CharField(max_length=160)
    url = models.URLField(max_length=1000)
    resource_type = models.CharField(max_length=20, choices=TYPES, default="general")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="resources", null=True, blank=True)
    task = models.ForeignKey("tasks.Task", on_delete=models.CASCADE, related_name="resources", null=True, blank=True)
    added_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="added_resources")
    is_task_link = models.BooleanField(default=False, help_text="Managed automatically from a task resource URL.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        if not self.project_id and not self.task_id:
            raise ValidationError("Attach a resource to a project or task.")

    def __str__(self):
        return self.title

class ActivityLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="worksync_activity")
    action = models.CharField(max_length=80)
    description = models.CharField(max_length=255)
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, null=True, blank=True, related_name="activity_logs")
    task = models.ForeignKey("tasks.Task", on_delete=models.CASCADE, null=True, blank=True, related_name="activity_logs")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

class Notification(models.Model):
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="worksync_notifications")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="sent_worksync_notifications")
    message = models.CharField(max_length=255)
    link = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
