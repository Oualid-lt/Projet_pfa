from django.db import models
from commandes.models import Commande
from livreurs.models import Livreur
from vehicules.models import Vehicule

class Livraison(models.Model):
    commande       = models.OneToOneField(Commande, on_delete=models.CASCADE)
    livreur        = models.ForeignKey(Livreur, on_delete=models.SET_NULL, null=True)
    vehicule       = models.ForeignKey(Vehicule, on_delete=models.SET_NULL, null=True)
    date_livraison = models.DateTimeField(null=True, blank=True)
    statut         = models.CharField(max_length=50, default="En attente")

    def __str__(self):
        return f"Livraison {self.id} - Commande {self.commande.id}"


# ✨ NOUVEAU : Position GPS du livreur
class LivreurPosition(models.Model):
    livreur    = models.OneToOneField(
        Livreur,
        on_delete=models.CASCADE,
        related_name='position'
    )
    latitude   = models.FloatField()
    longitude  = models.FloatField()
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Position {self.livreur} - ({self.latitude}, {self.longitude})"

    class Meta:
        db_table = "livraison_livreurposition"