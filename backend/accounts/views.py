from django.contrib.auth import authenticate, login, logout, get_user_model
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import AnonRateThrottle

from teams.models import Team, TeamMembership
from .serializers import RegisterSerializer, UserSerializer, ProfileUpdateSerializer

User = get_user_model()


class LoginRateThrottle(AnonRateThrottle):
    scope = "login"


class RegisterRateThrottle(AnonRateThrottle):
    scope = "register"


def user_payload(user):
    memberships = user.team_memberships.select_related("team").order_by("joined_at")
    teams = [{"id": item.team_id, "name": item.team.name, "role": item.role}
             for item in memberships]
    return {**UserSerializer(user).data, "teams": teams}


@method_decorator(csrf_protect, name="dispatch")
class RegisterView(APIView):
    throttle_classes = [RegisterRateThrottle]
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        with transaction.atomic():
            user = User.objects.create_user(
                username=data["username"], email=data["email"],
                password=data["password"], first_name=data.get("first_name", ""),
                last_name=data.get("last_name", ""),
            )
            team = Team.objects.create(
                name=f"{user.first_name or user.username}'s Workspace",
                created_by=user,
            )
            TeamMembership.objects.create(team=team, user=user, role="owner")
        login(request, user)
        return Response({"user": user_payload(user), "message": "Account created successfully."},
                        status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    throttle_classes = [LoginRateThrottle]
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        identifier = str(request.data.get("username", "")).strip()
        password = request.data.get("password", "")
        if not identifier or not password:
            return Response({"detail": "Enter your username/email and password."},
                            status=status.HTTP_400_BAD_REQUEST)
        username = identifier
        if "@" in identifier:
            user = User.objects.filter(email__iexact=identifier).first()
            username = user.username if user else identifier
        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response({"detail": "Invalid username/email or password."},
                            status=status.HTTP_400_BAD_REQUEST)
        login(request, user)
        return Response({"user": user_payload(user), "message": "Logged in successfully."})


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": user_payload(request.user)})

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"user": user_payload(request.user), "message": "Profile updated successfully."})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({"message": "Logged out successfully."})
