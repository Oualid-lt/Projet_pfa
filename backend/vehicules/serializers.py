from rest_framework import serializers
from .models import Vehicule

class VehiculeSerializer(serializers.ModelSerializer):
    type_display = serializers.SerializerMethodField()

    class Meta:
        model  = Vehicule
        fields = [
            'id', 'marque', 'modele',
            'immatriculation', 'capacite',
            'type_vehicule', 'type_display',
            'disponible'
        ]

    def get_type_display(self, obj):
        return obj.get_type_vehicule_display()