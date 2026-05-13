from django.db import models
from django.conf import settings

class Livreur(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='livreur_profil',
        null=True, blank=True
    )
    vehicule = models.ForeignKey(
        'vehicules.Vehicule',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='livreurs'
    )
    nom           = models.CharField(max_length=100)
    prenom        = models.CharField(max_length=100)
    telephone     = models.CharField(max_length=20)
    disponibilite = models.BooleanField(default=True)
    # ✅ AJOUT GPS
    latitude          = models.FloatField(null=True, blank=True)
    longitude         = models.FloatField(null=True, blank=True)
    derniere_position = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.nom} {self.prenom}"

    class Meta:
        verbose_name        = "Livreur"
        verbose_name_plural = "Livreurs"
        db_table            = "livreurs_livreur"