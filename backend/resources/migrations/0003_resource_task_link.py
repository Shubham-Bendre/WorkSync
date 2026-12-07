from django.conf import settings
from django.db import migrations, models


def backfill_task_resources(apps, schema_editor):
    Task = apps.get_model("tasks", "Task")
    Resource = apps.get_model("resources", "Resource")
    db = schema_editor.connection.alias
    for task in Task.objects.using(db).exclude(resource_url="").select_related("project", "created_by"):
        if not Resource.objects.using(db).filter(task_id=task.pk, is_task_link=True).exists():
            Resource.objects.using(db).create(
                title=f"{task.title} — task resource",
                url=task.resource_url,
                resource_type="general",
                project_id=task.project_id,
                task_id=task.pk,
                added_by_id=task.created_by_id,
                is_task_link=True,
            )


class Migration(migrations.Migration):
    dependencies = [("resources", "0002_phase6_resources_activity_notifications"), ("tasks", "0003_task_resource_url")]
    operations = [
        migrations.AddField(
            model_name="resource", name="is_task_link",
            field=models.BooleanField(default=False, help_text="Managed automatically from a task resource URL."),
        ),
        migrations.RunPython(backfill_task_resources, migrations.RunPython.noop),
    ]
