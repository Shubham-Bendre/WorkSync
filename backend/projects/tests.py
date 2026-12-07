from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Project
from teams.models import Team, TeamMembership

User = get_user_model()


class ProjectApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", password="StrongPass123!")
        self.other_user = User.objects.create_user(username="other", password="StrongPass123!")
        self.list_url = "/api/projects/"
        self.client.force_authenticate(user=self.owner)

    def test_authenticated_user_can_create_project(self):
        response = self.client.post(self.list_url, {
            "name": "Website Redesign",
            "description": "Refresh the public website.",
            "status": "planning",
            "start_date": date.today().isoformat(),
            "deadline": (date.today() + timedelta(days=30)).isoformat(),
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Project.objects.count(), 1)
        self.assertEqual(Project.objects.get().owner, self.owner)

    def test_user_only_sees_owned_projects(self):
        own = Project.objects.create(name="Mine", owner=self.owner)
        Project.objects.create(name="Other user's", owner=self.other_user)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in response.data], [own.id])

    def test_user_cannot_access_another_users_project(self):
        other_project = Project.objects.create(name="Private", owner=self.other_user)
        response = self.client.patch(f"{self.list_url}{other_project.id}/", {"name": "Changed"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_deadline_cannot_be_before_start_date(self):
        response = self.client.post(self.list_url, {
            "name": "Invalid dates",
            "start_date": (date.today() + timedelta(days=5)).isoformat(),
            "deadline": date.today().isoformat(),
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthenticated_user_cannot_list_projects(self):
        self.client.force_authenticate(user=None)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
    def test_owner_can_update_and_delete_project(self):
        project = Project.objects.create(name="Initial name", owner=self.owner)
        update_response = self.client.patch(
            f"{self.list_url}{project.id}/", {"name": "Updated name", "status": "active"}, format="json"
        )
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        project.refresh_from_db()
        self.assertEqual(project.name, "Updated name")
        delete_response = self.client.delete(f"{self.list_url}{project.id}/")
        self.assertEqual(delete_response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Project.objects.filter(id=project.id).exists())
    def test_linked_team_member_can_view_but_not_edit_project(self):
        team = Team.objects.create(name="Shared Team", created_by=self.owner)
        TeamMembership.objects.create(team=team, user=self.owner, role="owner")
        TeamMembership.objects.create(team=team, user=self.other_user, role="member")
        project = Project.objects.create(name="Shared Project", owner=self.owner, team=team)
        self.client.force_authenticate(user=self.other_user)
        detail = self.client.get(f"{self.list_url}{project.id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertFalse(detail.data["can_manage"])
        update = self.client.patch(f"{self.list_url}{project.id}/", {"name": "Changed"}, format="json")
        self.assertEqual(update.status_code, status.HTTP_403_FORBIDDEN)

    def test_project_cannot_be_linked_to_a_team_user_does_not_belong_to(self):
        team = Team.objects.create(name="Private Team", created_by=self.other_user)
        self.client.force_authenticate(user=self.owner)
        response = self.client.post(self.list_url, {"name": "Invalid Link", "team": team.id}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

