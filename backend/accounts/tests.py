from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from teams.models import TeamMembership

User = get_user_model()


class AuthenticationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.client.get("/api/csrf/")
        self.csrf = self.client.cookies["csrftoken"].value
        self.client.defaults["HTTP_X_CSRFTOKEN"] = self.csrf

    def test_registration_creates_user_and_owner_workspace(self):
        response = self.client.post("/api/auth/register/", {
            "username": "sam", "email": "sam@example.com",
            "password": "StrongPass!482", "confirm_password": "StrongPass!482",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="sam")
        self.assertTrue(user.check_password("StrongPass!482"))
        self.assertEqual(TeamMembership.objects.get(user=user).role, "owner")
        self.assertIn("sessionid", self.client.cookies)

    def test_login_and_current_user(self):
        User.objects.create_user(username="sam", email="sam@example.com", password="StrongPass!482")
        response = self.client.post("/api/auth/login/", {
            "username": "sam@example.com", "password": "StrongPass!482"
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)

    def test_me_requires_authentication(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 403)
