from teams.models import TeamMembership


def can_manage_project(user, project):
    if not user or not user.is_authenticated or not project:
        return False
    if project.owner_id == user.id:
        return True
    return bool(project.team_id and TeamMembership.objects.filter(
        team_id=project.team_id, user=user, role__in=["owner", "admin"]
    ).exists())


def can_share_item(user, item, project):
    if not user or not user.is_authenticated:
        return False
    if getattr(item, "created_by_id", None) == user.id or getattr(item, "added_by_id", None) == user.id:
        return True
    return can_manage_project(user, project)
