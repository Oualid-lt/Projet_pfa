from django.urls import path
from . import views

urlpatterns = [
    # ✨ NOUVEAU : Tracking GPS
    path('position/update/',  views.update_position,        name='update-position'),
    path('position/all/',     views.get_all_positions,      name='all-positions'),
    path('position/my/',      views.get_my_livreur_position, name='my-livreur-position'),
]