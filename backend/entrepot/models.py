from django.db import models

class Ville(models.Model):
    nom  = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=10, unique=True)

    class Meta:
        db_table = 'ville'
        ordering = ['nom']

    def __str__(self):
        return self.nom


class Entrepot(models.Model):
    nom       = models.CharField(max_length=100)
    ville     = models.ForeignKey(Ville, on_delete=models.CASCADE, related_name='entrepots')
    adresse   = models.CharField(max_length=255)
    actif     = models.BooleanField(default=True)
    latitude  = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)

    class Meta:
        db_table = 'entrepot'
        ordering = ['ville__nom', 'nom']

    def __str__(self):
        return f"{self.nom} — {self.ville.nom}"