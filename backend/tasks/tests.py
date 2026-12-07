from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APITestCase

from projects.models import Project
from teams.models import Team, TeamMembership
from .models import Task

User = get_user_model()


class TaskApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="taskowner", password="StrongPass!482")
        self.member = User.objects.create_user(username="taskmember", password="StrongPass!482")
        self.outsider = User.objects.create_user(username="taskoutsider", password="StrongPass!482")
        self.team = Team.objects.create(name="Build Team", created_by=self.owner)
        TeamMembership.objects.create(team=self.team, user=self.owner, role="owner")
        TeamMembership.objects.create(team=self.team, user=self.member, role="member")
        self.project = Project.objects.create(name="WorkSync", owner=self.owner, team=self.team)
        self.url = "/api/tasks/"
        self.client.force_authenticate(user=self.owner)

    def test_project_owner_can_create_task_assigned_to_team_member(self):
        response = self.client.post(self.url, {
            "title": "Build task board", "project": self.project.id,
            "assigned_to": self.member.id, "priority": "urgent",
            "status": "todo", "due_date": (date.today() + timedelta(days=5)).isoformat(),
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(Task.objects.count(), 1)
        self.assertEqual(Task.objects.get().created_by, self.owner)
        self.assertEqual(response.data["priority"], "urgent")

    def test_team_member_can_view_project_tasks(self):
        task = Task.objects.create(title="Member task", project=self.project, created_by=self.owner, assigned_to=self.member)
        self.client.force_authenticate(user=self.member)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual([row["id"] for row in response.data], [task.id])

    def test_assignee_can_update_status_only(self):
        task = Task.objects.create(title="Assigned", project=self.project, created_by=self.owner, assigned_to=self.member)
        self.client.force_authenticate(user=self.member)
        response = self.client.patch(f"{self.url}{task.id}/", {"status": "in_progress"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["status"], "in_progress")
        denied = self.client.patch(f"{self.url}{task.id}/", {"priority": "urgent"}, format="json")
        self.assertEqual(denied.status_code, 403)

    def test_non_team_user_cannot_be_assigned(self):
        self.client.force_authenticate(user=self.owner)
        response = self.client.post(self.url, {
            "title": "Invalid assignment", "project": self.project.id,
            "assigned_to": self.outsider.id,
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_outsider_cannot_view_team_tasks(self):
        Task.objects.create(title="Private task", project=self.project, created_by=self.owner)
        self.client.force_authenticate(user=self.outsider)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_filters_work(self):
        Task.objects.create(title="Urgent bug", project=self.project, created_by=self.owner, priority="urgent", status="todo")
        Task.objects.create(title="Done feature", project=self.project, created_by=self.owner, priority="low", status="done")
        response = self.client.get(self.url, {"priority": "urgent", "status": "todo"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["title"], "Urgent bug")

    def test_assigned_user_cannot_delete_task(self):
        task = Task.objects.create(title="Keep me", project=self.project, created_by=self.owner, assigned_to=self.member)
        self.client.force_authenticate(user=self.member)
        response = self.client.delete(f"{self.url}{task.id}/")
        self.assertEqual(response.status_code, 403)


class TaskModelTests(TestCase):
    def test_default_status_and_priority(self):
        user = User.objects.create_user(username="modeluser", password="StrongPass!482")
        project = Project.objects.create(name="Model Project", owner=user)
        task = Task.objects.create(title="Default task", project=project, created_by=user)
        self.assertEqual(task.status, "todo")
        self.assertEqual(task.priority, "medium")
