from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("tasks", "0002_task_urgent_priority"),
    ]

    operations = [
        migrations.AddField(
            model_name="task",
            name="resource_url",
            field=models.URLField(
                blank=True,
                help_text="Optional link to the tool, document, repository or reference used for this task.",
                max_length=1000,
            ),
        ),
    ]
