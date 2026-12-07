from django.conf import settings
from django.db import models
class Team(models.Model):
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_teams")
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.name
class TeamMembership(models.Model):
    ROLE = [("owner","Owner"),("admin","Admin"),("member","Member")]
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="team_memberships")
    role = models.CharField(max_length=20, choices=ROLE, default="member")
    joined_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["team","user"], name="unique_team_member")]
    def __str__(self):
        return f"{self.user} - {self.team} ({self.role})"
