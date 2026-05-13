from rest_framework import serializers
from .models import Message

class MessageSerializer(serializers.ModelSerializer):
    expediteur_nom   = serializers.SerializerMethodField()
    destinataire_nom = serializers.SerializerMethodField()
    type_message     = serializers.SerializerMethodField()

    class Meta:
        model  = Message
        fields = ['id', 'expediteur', 'expediteur_nom', 'destinataire',
                  'destinataire_nom', 'contenu', 'lu', 'created_at', 'type_message']
        read_only_fields = ['expediteur', 'created_at']

    def get_expediteur_nom(self, obj):
        return f"{obj.expediteur.first_name} {obj.expediteur.last_name}".strip() or obj.expediteur.username

    def get_destinataire_nom(self, obj):
        return f"{obj.destinataire.first_name} {obj.destinataire.last_name}".strip() or obj.destinataire.username

    def get_type_message(self, obj):
        request = self.context.get('request')
        if request and obj.expediteur == request.user:
            return 'envoye'
        return 'recu'