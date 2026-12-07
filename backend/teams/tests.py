from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Team, TeamMembership

User = get_user_model()


class TeamAPITests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="teamowner", email="owner@example.com", password="StrongPass!482")
        self.admin = User.objects.create_user(username="teamadmin", email="admin@example.com", password="StrongPass!482")
        self.member = User.objects.create_user(username="teammember", email="member@example.com", password="StrongPass!482")
        self.outsider = User.objects.create_user(username="outsider", email="outside@example.com", password="StrongPass!482")
        self.team = Team.objects.create(name="QA Team", created_by=self.owner)
        self.owner_membership = TeamMembership.objects.create(team=self.team, user=self.owner, role="owner")
        self.admin_membership = TeamMembership.objects.create(team=self.team, user=self.admin, role="admin")
        self.member_membership = TeamMembership.objects.create(team=self.team, user=self.member, role="member")

    def test_user_can_create_team_and_becomes_owner(self):
        self.client.force_authenticate(self.outsider)
        response = self.client.post("/api/teams/", {"name": "New Team", "description": "Build things"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["my_role"], "owner")
        self.assertTrue(TeamMembership.objects.filter(team_id=response.data["id"], user=self.outsider, role="owner").exists())

    def test_team_list_only_returns_memberships(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get("/api/teams/").data, [])

    def test_owner_can_add_existing_user(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(f"/api/teams/{self.team.id}/members/", {"identifier": "outsider"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(TeamMembership.objects.filter(team=self.team, user=self.outsider, role="member").exists())

    def test_admin_can_add_member_but_cannot_change_roles(self):
        self.client.force_authenticate(self.admin)
        add_response = self.client.post(f"/api/teams/{self.team.id}/members/", {"identifier": "outsider@example.com"}, format="json")
        self.assertEqual(add_response.status_code, 201)
        role_response = self.client.patch(f"/api/teams/{self.team.id}/members/{self.member_membership.id}/", {"role": "admin"}, format="json")
        self.assertEqual(role_response.status_code, 403)

    def test_owner_can_promote_member_to_admin(self):
        self.client.force_authenticate(self.owner)
        response = self.client.patch(f"/api/teams/{self.team.id}/members/{self.member_membership.id}/", {"role": "admin"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["role"], "admin")

    def test_member_cannot_manage_members(self):
        self.client.force_authenticate(self.member)
        response = self.client.post(f"/api/teams/{self.team.id}/members/", {"identifier": "outsider"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_outsider_cannot_view_team(self):
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f"/api/teams/{self.team.id}/")
        self.assertEqual(response.status_code, 404)

    def test_owner_cannot_be_removed(self):
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f"/api/teams/{self.team.id}/members/{self.owner_membership.id}/")
        self.assertEqual(response.status_code, 400)
