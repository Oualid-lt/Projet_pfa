from django.db import models
from entrepot.models import Ville

class Tarif(models.Model):
    ville_depart  = models.ForeignKey(Ville, on_delete=models.CASCADE, related_name='tarifs_depart')
    ville_arrivee = models.ForeignKey(Ville, on_delete=models.CASCADE, related_name='tarifs_arrivee')
    prix_base     = models.DecimalField(max_digits=10, decimal_places=2)
    # Options supplémentaires
    prix_collecte_domicile  = models.DecimalField(max_digits=10, decimal_places=2, default=20.00)
    prix_livraison_domicile = models.DecimalField(max_digits=10, decimal_places=2, default=20.00)

    class Meta:
        db_table = 'tarif'
        unique_together = ['ville_depart', 'ville_arrivee']

    def __str__(self):
        return f"{self.ville_depart} → {self.ville_arrivee} : {self.prix_base} MAD"