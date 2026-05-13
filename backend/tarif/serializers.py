from rest_framework import serializers
from .models import Tarif

class TarifSerializer(serializers.ModelSerializer):
    ville_depart_nom  = serializers.SerializerMethodField()
    ville_arrivee_nom = serializers.SerializerMethodField()

    class Meta:
        model  = Tarif
        fields = ['id', 'ville_depart', 'ville_depart_nom',
                  'ville_arrivee', 'ville_arrivee_nom',
                  'prix_base', 'prix_collecte_domicile', 'prix_livraison_domicile']

    def get_ville_depart_nom(self, obj):
        return obj.ville_depart.nom

    def get_ville_arrivee_nom(self, obj):
        return obj.ville_arrivee.nom