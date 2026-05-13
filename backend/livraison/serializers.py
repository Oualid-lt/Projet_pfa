from rest_framework import serializers
from .models import Livraison, LivreurPosition

class LivreurPositionSerializer(serializers.ModelSerializer):
    # ✅ AJOUT : récupère le prénom + nom depuis le modèle Livreur
    livreur_nom = serializers.SerializerMethodField()

    class Meta:
        model  = LivreurPosition
        fields = ['livreur', 'livreur_nom', 'latitude', 'longitude', 'updated_at']

    def get_livreur_nom(self, obj):
        # ✅ combine prénom + nom du livreur lié
        return f"{obj.livreur.prenom} {obj.livreur.nom}"

class LivraisonSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Livraison
        fields = '__all__'