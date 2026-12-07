from rest_framework.permissions import BasePermission


def user_has_team_role(user, team, roles=("owner", "admin", "member")):
    if not user or not user.is_authenticated:
        return False
    return team.memberships.filter(user=user, role__in=roles).exists()


class IsTeamMember(BasePermission):
    """Allow authenticated users who belong to the team."""
    message = "You are not a member of this team."

    def has_permission(self, request, view):
        team_id = view.kwargs.get("team_id")
        return bool(team_id and request.user.is_authenticated and
                    request.user.team_memberships.filter(team_id=team_id).exists())

    def has_object_permission(self, request, view, obj):
        team = getattr(obj, "team", None)
        return bool(team and user_has_team_role(request.user, team))


class IsTeamOwnerOrAdmin(IsTeamMember):
    """Allow only team owners/admins to perform management operations."""
    message = "Only a team owner or admin can perform this action."

    def has_permission(self, request, view):
        team_id = view.kwargs.get("team_id")
        return bool(team_id and request.user.is_authenticated and
                    request.user.team_memberships.filter(
                        team_id=team_id, role__in=["owner", "admin"]
                    ).exists())

    def has_object_permission(self, request, view, obj):
        team = getattr(obj, "team", None)
        return bool(team and user_has_team_role(request.user, team, ("owner", "admin")))
