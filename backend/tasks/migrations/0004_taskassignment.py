from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [("tasks", "0003_task_resource_url"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [migrations.CreateModel(name="TaskAssignment", fields=[
        ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
        ("status", models.CharField(choices=[("pending", "Pending"), ("accepted", "Accepted"), ("rejected", "Rejected")], default="pending", max_length=12)),
        ("created_at", models.DateTimeField(auto_now_add=True)),
        ("responded_at", models.DateTimeField(blank=True, null=True)),
        ("assigned_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="created_external_task_assignments", to=settings.AUTH_USER_MODEL)),
        ("task", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="external_assignments", to="tasks.task")),
        ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="external_task_assignments", to=settings.AUTH_USER_MODEL)),
    ], options={"ordering": ["-created_at"]}),
    migrations.AddConstraint(model_name="taskassignment", constraint=models.UniqueConstraint(fields=("task", "user"), name="unique_external_task_user"))]
