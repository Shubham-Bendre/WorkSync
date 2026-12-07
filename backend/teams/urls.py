from django.urls import path
from .views import TeamDetailView, TeamListCreateView, TeamMemberDetailView, TeamMembersView

urlpatterns = [
    path("", TeamListCreateView.as_view(), name="team-list-create"),
    path("<int:team_id>/", TeamDetailView.as_view(), name="team-detail"),
    path("<int:team_id>/members/", TeamMembersView.as_view(), name="team-members"),
    path("<int:team_id>/members/<int:membership_id>/", TeamMemberDetailView.as_view(), name="team-member-detail"),
]
