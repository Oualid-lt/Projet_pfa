from rest_framework import serializers
from .models import Commande

class CommandeSerializer(serializers.ModelSerializer):
    client_nom              = serializers.SerializerMethodField()
    livreur_nom             = serializers.SerializerMethodField()
    statut_display          = serializers.SerializerMethodField()
    entrepot_depart_detail  = serializers.SerializerMethodField()
    entrepot_arrivee_detail = serializers.SerializerMethodField()
    type_vehicule_requis    = serializers.SerializerMethodField()
    adresse_livraison       = serializers.CharField(required=False, allow_blank=True)
    adresse_collecte        = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model  = Commande
        fields = [
            'id', 'client', 'client_nom',
            'livreur', 'livreur_nom',
            'description', 'adresse_livraison',
            'prix_total', 'statut', 'statut_display',
            'date_creation', 'date_mise_a_jour',
            'entrepot_depart', 'entrepot_depart_detail',
            'entrepot_arrivee', 'entrepot_arrivee_detail',
            'collecte_domicile', 'livraison_domicile', 'adresse_collecte',
            'poids', 'type_vehicule_requis',
        ]
        read_only_fields = [
            'id', 'client', 'date_creation', 'date_mise_a_jour',
            'statut',
            # ✅ FIX : 'prix_total' retiré des read_only
            # Il est calculé côté serveur et passé via serializer.save(prix_total=...)
        ]

    def get_client_nom(self, obj):
        return f"{obj.client.first_name} {obj.client.last_name}"

    def get_livreur_nom(self, obj):
        if obj.livreur:
            return f"{obj.livreur.prenom} {obj.livreur.nom}"
        return None

    def get_statut_display(self, obj):
        return obj.get_statut_display()

    def get_type_vehicule_requis(self, obj):
        return obj.get_type_vehicule_requis()

    def get_entrepot_depart_detail(self, obj):
        if obj.entrepot_depart:
            return {
                'id':      obj.entrepot_depart.id,
                'nom':     obj.entrepot_depart.nom,
                'ville':   obj.entrepot_depart.ville.nom,
                'adresse': obj.entrepot_depart.adresse,
            }
        return None

    def get_entrepot_arrivee_detail(self, obj):
        if obj.entrepot_arrivee:
            return {
                'id':      obj.entrepot_arrivee.id,
                'nom':     obj.entrepot_arrivee.nom,
                'ville':   obj.entrepot_arrivee.ville.nom,
                'adresse': obj.entrepot_arrivee.adresse,
            }
        return None

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['client'] = request.user
        return super().create(validated_data)