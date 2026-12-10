from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [
        ("projects", "0002_project_team"),
        ("tasks", "0004_taskassignment"),
        ("resources", "0003_resource_task_link"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]
    operations = [
        migrations.CreateModel(name="ProjectConnection", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("created_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="created_project_connections", to=settings.AUTH_USER_MODEL)),
            ("project_a", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="connections_from", to="projects.project")),
            ("project_b", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="connections_to", to="projects.project")),
        ]),
        migrations.AddConstraint(model_name="projectconnection", constraint=models.UniqueConstraint(fields=("project_a", "project_b"), name="unique_project_connection")),
        migrations.CreateModel(name="TaskShare", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("shared_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="created_task_shares", to=settings.AUTH_USER_MODEL)),
            ("target_project", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="shared_tasks", to="projects.project")),
            ("task", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="project_shares", to="tasks.task")),
        ]),
        migrations.AddConstraint(model_name="taskshare", constraint=models.UniqueConstraint(fields=("task", "target_project"), name="unique_task_project_share")),
        migrations.CreateModel(name="ResourceShare", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("shared_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="created_resource_shares", to=settings.AUTH_USER_MODEL)),
            ("target_project", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="shared_resources", to="projects.project")),
            ("resource", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="project_shares", to="resources.resource")),
        ]),
        migrations.AddConstraint(model_name="resourceshare", constraint=models.UniqueConstraint(fields=("resource", "target_project"), name="unique_resource_project_share")),
    ]
