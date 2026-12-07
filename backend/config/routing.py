from django.urls import re_path
from meetings.consumers import MeetingConsumer

websocket_urlpatterns = [
    re_path(r"^ws/meetings/(?P<room_code>[0-9a-fA-F-]+)/$", MeetingConsumer.as_asgi()),
]
