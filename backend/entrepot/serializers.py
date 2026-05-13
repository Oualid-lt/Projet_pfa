from rest_framework import serializers
from .models import Ville, Entrepot

class VilleSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Ville
        fields = ['id', 'nom', 'code']


class EntrepotSerializer(serializers.ModelSerializer):
    ville_nom = serializers.SerializerMethodField()

    class Meta:
        model  = Entrepot
        fields = ['id', 'nom', 'ville', 'ville_nom', 'adresse', 'actif']

    def get_ville_nom(self, obj):
        return obj.ville.nom