from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Team, TeamMembership
from .serializers import (
    AddTeamMemberSerializer,
    TeamMembershipSerializer,
    TeamRoleSerializer,
    TeamSerializer,
)

User = get_user_model()


def membership_for(user, team):
    return TeamMembership.objects.filter(user=user, team=team).first()


def can_manage_members(user, team):
    membership = membership_for(user, team)
    return bool(membership and membership.role in ("owner", "admin"))


class TeamListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        teams = Team.objects.filter(memberships__user=request.user).distinct().order_by("name")
        return Response(TeamSerializer(teams, many=True, context={"request": request}).data)

    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        description = str(request.data.get("description", "")).strip()
        if not name:
            return Response({"name": ["Team name is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if len(name) > 120:
            return Response({"name": ["Team name cannot exceed 120 characters."]}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            team = Team.objects.create(name=name, description=description, created_by=request.user)
            TeamMembership.objects.create(team=team, user=request.user, role="owner")
        return Response(TeamSerializer(team, context={"request": request}).data,
                        status=status.HTTP_201_CREATED)


class TeamDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_team(self, request, team_id):
        team = get_object_or_404(Team.objects.prefetch_related("memberships"), pk=team_id)
        if not membership_for(request.user, team):
            return None
        return team

    def get(self, request, team_id):
        team = self.get_team(request, team_id)
        if team is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(TeamSerializer(team, context={"request": request}).data)

    def patch(self, request, team_id):
        team = self.get_team(request, team_id)
        if team is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        membership = membership_for(request.user, team)
        if membership.role != "owner":
            return Response({"detail": "Only the team owner can edit team details."},
                            status=status.HTTP_403_FORBIDDEN)
        name = request.data.get("name", team.name)
        description = request.data.get("description", team.description)
        name = str(name).strip()
        if not name or len(name) > 120:
            return Response({"name": ["Enter a team name of 1–120 characters."]},
                            status=status.HTTP_400_BAD_REQUEST)
        team.name = name
        team.description = str(description).strip()
        team.save(update_fields=["name", "description"])
        return Response(TeamSerializer(team, context={"request": request}).data)


class TeamMembersView(APIView):
    permission_classes = [IsAuthenticated]

    def get_team(self, request, team_id):
        team = get_object_or_404(Team, pk=team_id)
        if not membership_for(request.user, team):
            return None
        return team

    def get(self, request, team_id):
        team = self.get_team(request, team_id)
        if team is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        memberships = team.memberships.select_related("user").order_by("user__username")
        return Response(TeamMembershipSerializer(memberships, many=True).data)

    def post(self, request, team_id):
        team = self.get_team(request, team_id)
        if team is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        if not can_manage_members(request.user, team):
            return Response({"detail": "Only team owners and admins can add members."},
                            status=status.HTTP_403_FORBIDDEN)
        serializer = AddTeamMemberSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        target_user = serializer.context["target_user"]
        if TeamMembership.objects.filter(team=team, user=target_user).exists():
            return Response({"detail": "This user is already a member of the team."},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            membership = TeamMembership.objects.create(team=team, user=target_user, role="member")
        except IntegrityError:
            return Response({"detail": "This user is already a member of the team."},
                            status=status.HTTP_400_BAD_REQUEST)
        return Response(TeamMembershipSerializer(membership).data, status=status.HTTP_201_CREATED)


class TeamMemberDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_membership_and_actor(self, request, team_id, membership_id):
        team = get_object_or_404(Team, pk=team_id)
        actor_membership = membership_for(request.user, team)
        target = get_object_or_404(TeamMembership.objects.select_related("user"),
                                   pk=membership_id, team=team)
        return team, actor_membership, target

    def patch(self, request, team_id, membership_id):
        team, actor, target = self.get_membership_and_actor(request, team_id, membership_id)
        if actor is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        if actor.role != "owner":
            return Response({"detail": "Only the team owner can change member roles."},
                            status=status.HTTP_403_FORBIDDEN)
        if target.role == "owner":
            return Response({"detail": "The owner role cannot be changed here."},
                            status=status.HTTP_400_BAD_REQUEST)
        serializer = TeamRoleSerializer(target, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(TeamMembershipSerializer(target).data)

    def delete(self, request, team_id, membership_id):
        team, actor, target = self.get_membership_and_actor(request, team_id, membership_id)
        if actor is None:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)
        if target.role == "owner":
            return Response({"detail": "The team owner cannot be removed."},
                            status=status.HTTP_400_BAD_REQUEST)
        if actor.role == "owner":
            pass
        elif actor.role == "admin" and target.role == "member":
            pass
        else:
            return Response({"detail": "You do not have permission to remove this member."},
                            status=status.HTTP_403_FORBIDDEN)
        target.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
