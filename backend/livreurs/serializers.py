from rest_framework import serializers
from .models import Livreur
from livraison.models import LivreurPosition
from vehicules.serializers import VehiculeSerializer


class LivreurSerializer(serializers.ModelSerializer):
    vehicule_detail = VehiculeSerializer(source='vehicule', read_only=True)
    nom       = serializers.SerializerMethodField()
    prenom    = serializers.SerializerMethodField()
    telephone = serializers.SerializerMethodField()

    class Meta:
        model  = Livreur
        fields = [
            'id', 'user',
            'nom', 'prenom', 'telephone',
            'disponibilite',
            'vehicule', 'vehicule_detail',
        ]
        read_only_fields = ['id', 'user']

    def get_nom(self, obj):
        if obj.nom:
            return obj.nom
        if obj.user:
            return obj.user.last_name or '—'
        return '—'

    def get_prenom(self, obj):
        if obj.prenom:
            return obj.prenom
        if obj.user:
            return obj.user.first_name or '—'
        return '—'

    def get_telephone(self, obj):
        if obj.telephone:
            return obj.telephone
        if obj.user:
            return getattr(obj.user, 'telephone', None) or '—'
        return '—'


class LivreurPositionSerializer(serializers.ModelSerializer):
    """
    ✅ Serializer pour LivreurPosition.
    Expose lat/lng + nom du livreur pour le frontend.
    """
    lat         = serializers.FloatField(source='latitude')
    lng         = serializers.FloatField(source='longitude')
    nom         = serializers.SerializerMethodField()
    livreur_nom = serializers.SerializerMethodField()

    class Meta:
        model  = LivreurPosition
        fields = [
            'livreur',      # ID du livreur
            'lat',
            'lng',
            'nom',
            'livreur_nom',
            'updated_at',
        ]

    def get_nom(self, obj):
        return f"{obj.livreur.prenom} {obj.livreur.nom}"

    def get_livreur_nom(self, obj):
        return f"{obj.livreur.prenom} {obj.livreur.nom}"