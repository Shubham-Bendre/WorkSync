from django.db.models.signals import post_save
from django.dispatch import receiver
from tasks.models import Task
from .models import Notification, Resource

@receiver(post_save, sender=Task)
def sync_task_resource(sender, instance, created, **kwargs):
    existing = Resource.objects.filter(task=instance, is_task_link=True).first()
    if not instance.resource_url:
        if existing:
            existing.delete()
        return
    title = f"{instance.title} — task resource"
    resource_type = "general"
    url_lower = instance.resource_url.lower()
    if "github.com" in url_lower:
        resource_type = "github"
    elif "figma.com" in url_lower:
        resource_type = "figma"
    elif "drive.google.com" in url_lower:
        resource_type = "drive"
    elif "notion.so" in url_lower or "notion.site" in url_lower:
        resource_type = "notion"
    if existing:
        existing.title = title
        existing.url = instance.resource_url
        existing.project = instance.project
        existing.resource_type = resource_type
        existing.save(update_fields=["title", "url", "project", "resource_type", "updated_at"])
    else:
        Resource.objects.create(
            title=title, url=instance.resource_url, resource_type=resource_type,
            project=instance.project, task=instance, added_by=instance.created_by,
            is_task_link=True,
        )

@receiver(post_save, sender=Task)
def task_assignment_notification(sender, instance, created, **kwargs):
    if created and instance.assigned_to_id and instance.assigned_to_id != instance.created_by_id:
        Notification.objects.create(recipient=instance.assigned_to, actor=instance.created_by, message=f"You were assigned a task: {instance.title}", link="/tasks")
