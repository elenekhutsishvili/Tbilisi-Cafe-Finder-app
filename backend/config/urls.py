"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from cafes.recommendation_views import recommendation_list
from cafes.preferences_views import PreferencesView
from cafes.favorites_views import favorites_list, favorite_delete

def health_check(request):
    return JsonResponse({
        "status": "ok",
        "message": "Tbilisi Cafe Finder API is running"
    })


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check),
    path("api/cafes/", include("cafes.urls")),
    path("api/auth/", include("accounts.urls")),
    path("api/recommendations/", recommendation_list, name="recommendations"),
    path("api/preferences/", PreferencesView.as_view(), name="preferences"),
    path("api/favorites/",favorites_list,name="favorites-list",),
    path("api/favorites/<int:cafe_id>/",favorite_delete,name="favorite-delete", ),
]



# Serve uploaded images during local development only.
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )