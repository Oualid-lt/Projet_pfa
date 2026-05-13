from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    LivreurViewSet,
    update_position,
    get_all_positions,
    get_my_livreur_position,
    get_position_par_commande,   # ✅ NOUVEAU
)

router = DefaultRouter()
router.register(r'', LivreurViewSet, basename='livreur')

urlpatterns = [
    # ── Routes spécifiques AVANT le router ────────────────────────
    # (Doit être avant include(router.urls) pour éviter les conflits)

    # Position du livreur connecté (usage livreur)
    path('ma-position/',                         get_my_livreur_position,  name='ma-position'),

    # Mise à jour position depuis Flutter
    path('update-position/',                     update_position,          name='update-position'),

    # Toutes les positions — admin uniquement
    path('positions/all/',                       get_all_positions,        name='all-positions'),

    # ✅ NOUVEAU : position du livreur pour une commande (usage client React)
    # Appelé par api.js → getMyLivreurPosition(commandeId)
    # → GET /api/livreurs/position-commande/{commande_id}/
    path('position-commande/<int:commande_id>/', get_position_par_commande, name='position-par-commande'),

    # ── Router (ViewSet) ──────────────────────────────────────────
    path('', include(router.urls)),
]