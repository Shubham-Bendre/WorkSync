from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Team, TeamMembership

User = get_user_model()


class TeamSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source="created_by.username", read_only=True)
    my_role = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = ["id", "name", "description", "created_by", "created_by_username",
                  "created_at", "my_role", "member_count"]
        read_only_fields = ["id", "created_by", "created_by_username", "created_at", "my_role", "member_count"]

    def get_member_count(self, obj):
        return obj.memberships.count()

    def get_my_role(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        membership = obj.memberships.filter(user=request.user).only("role").first()
        return membership.role if membership else None


class TeamMembershipSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)

    class Meta:
        model = TeamMembership
        fields = ["id", "user", "username", "email", "first_name", "last_name", "role", "joined_at"]
        read_only_fields = ["id", "user", "username", "email", "first_name", "last_name", "joined_at"]


class AddTeamMemberSerializer(serializers.Serializer):
    identifier = serializers.CharField(max_length=254)

    def validate_identifier(self, value):
        identifier = value.strip()
        if not identifier:
            raise serializers.ValidationError("Enter a username or email address.")
        user = User.objects.filter(username__iexact=identifier).first()
        if user is None and "@" in identifier:
            user = User.objects.filter(email__iexact=identifier).first()
        if user is None:
            raise serializers.ValidationError("No WorkSync account was found with that username or email.")
        request = self.context.get("request")
        if request and user.pk == request.user.pk:
            raise serializers.ValidationError("You are already part of this team.")
        self.context["target_user"] = user
        return identifier


class TeamRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeamMembership
        fields = ["role"]

    def validate_role(self, value):
        if value not in ("admin", "member"):
            raise serializers.ValidationError("A team owner cannot be reassigned through this action.")
        return value
