from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
def health_check(request):
    return JsonResponse({"status": "ok", "service": "WorkSync API"})
@ensure_csrf_cookie
def csrf_bootstrap(request):
    return JsonResponse({"csrfToken": get_token(request)})
