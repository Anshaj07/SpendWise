from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status


class AuthenticationTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="testaccount",
            email="account@example.com",
            password="StrongPassword@123"
        )

    def test_registration(self):
        response = self.client.post("/api/auth/register/", {
            "username": "newuser",
            "email": "new@example.com",
            "first_name": "New",
            "last_name": "User",
            "password": "StrongPassword@456",
            "confirm_password": "StrongPassword@456"
        })

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="newuser").exists())

    def test_password_mismatch(self):
        response = self.client.post("/api/auth/register/", {
            "username": "newuser",
            "email": "new@example.com",
            "password": "StrongPassword@456",
            "confirm_password": "DifferentPassword@456"
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login(self):
        response = self.client.post("/api/auth/login/", {
            "username": "testaccount",
            "password": "StrongPassword@123"
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_invalid_login(self):
        response = self.client.post("/api/auth/login/", {
            "username": "testaccount",
            "password": "WrongPassword"
        })

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthorized_profile(self):
        response = self.client.get("/api/auth/profile/")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_profile(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get("/api/auth/profile/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "testaccount")

    def test_update_profile(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch("/api/auth/profile/", {
            "first_name": "Updated",
            "last_name": "User"
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()

        self.assertEqual(self.user.first_name, "Updated")

    def test_refresh_token(self):
        login = self.client.post("/api/auth/login/", {
            "username": "testaccount",
            "password": "StrongPassword@123"
        })

        response = self.client.post("/api/auth/token/refresh/", {
            "refresh": login.data["refresh"]
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)