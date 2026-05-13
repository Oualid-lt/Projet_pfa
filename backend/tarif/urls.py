from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TarifViewSet

router = DefaultRouter()
router.register(r'', TarifViewSet, basename='tarif')

urlpatterns = [
    path('', include(router.urls)),
]