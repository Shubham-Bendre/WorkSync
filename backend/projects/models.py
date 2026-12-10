from django.conf import settings
from django.db import models


class Project(models.Model):
    STATUS = [
        ("planning", "Planning"),
        ("active", "Active"),
        ("on_hold", "On hold"),
        ("completed", "Completed"),
    ]

    name = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="owned_projects")
    # Optional team link: existing projects remain personal until their owner links a team.
    team = models.ForeignKey(
        "teams.Team", on_delete=models.SET_NULL, null=True, blank=True, related_name="projects"
    )
    status = models.CharField(max_length=20, choices=STATUS, default="planning")
    start_date = models.DateField(null=True, blank=True)
    deadline = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class ProjectConnection(models.Model):
    """A two-way collaboration link between projects; it does not move data."""
    project_a = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="connections_from")
    project_b = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="connections_to")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_project_connections")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["project_a", "project_b"], name="unique_project_connection")]

    def save(self, *args, **kwargs):
        if self.project_a_id and self.project_b_id and self.project_a_id > self.project_b_id:
            self.project_a_id, self.project_b_id = self.project_b_id, self.project_a_id
        if self.project_a_id == self.project_b_id:
            raise ValueError("A project cannot be connected to itself.")
        super().save(*args, **kwargs)


class TaskShare(models.Model):
    """Grants read access to one task from another connected project."""
    task = models.ForeignKey("tasks.Task", on_delete=models.CASCADE, related_name="project_shares")
    target_project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="shared_tasks")
    shared_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_task_shares")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["task", "target_project"], name="unique_task_project_share")]


class ResourceShare(models.Model):
    """Grants read access to one resource from another connected project."""
    resource = models.ForeignKey("resources.Resource", on_delete=models.CASCADE, related_name="project_shares")
    target_project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="shared_resources")
    shared_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_resource_shares")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["resource", "target_project"], name="unique_resource_project_share")]
