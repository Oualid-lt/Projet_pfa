from rest_framework import serializers
from .models import Avis

class AvisSerializer(serializers.ModelSerializer):
    client_nom  = serializers.SerializerMethodField()
    livreur_nom = serializers.SerializerMethodField()

    class Meta:
        model  = Avis
        fields = [
            'id', 'client', 'client_nom',
            'livreur', 'livreur_nom',
            'commande', 'note', 'commentaire', 'date_avis'
        ]
        read_only_fields = ['id', 'client', 'date_avis']

    def get_client_nom(self, obj):
        return f"{obj.client.first_name} {obj.client.last_name}"

    def get_livreur_nom(self, obj):
        return f"{obj.livreur.prenom} {obj.livreur.nom}"

    def validate_note(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("La note doit être entre 1 et 5.")
        return value

    def validate(self, data):
        request  = self.context.get('request')
        commande = data.get('commande')

        # Vérifie que la commande appartient au client
        if commande.client != request.user:
            raise serializers.ValidationError("Cette commande ne vous appartient pas.")

        # Vérifie que la commande est livrée
        if commande.statut != 'livre':
            raise serializers.ValidationError("Vous ne pouvez noter que les commandes livrées.")

        # Vérifie que la commande a un livreur
        if not commande.livreur:
            raise serializers.ValidationError("Cette commande n'a pas de livreur assigné.")

        # Vérifie qu'un avis n'existe pas déjà
        if Avis.objects.filter(commande=commande).exists():
            raise serializers.ValidationError("Vous avez déjà noté cette commande.")

        # Assigne automatiquement le livreur
        data['livreur'] = commande.livreur
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['client'] = request.user
        return super().create(validated_data)