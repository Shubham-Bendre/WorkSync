from django.contrib import admin
from .models import Meeting, MeetingParticipant

class MeetingParticipantInline(admin.TabularInline):
    model = MeetingParticipant
    extra = 0

@admin.register(Meeting)
class MeetingAdmin(admin.ModelAdmin):
    list_display = ("title", "team", "host", "status", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("title", "room_code", "team__name", "host__username")
    inlines = [MeetingParticipantInline]
