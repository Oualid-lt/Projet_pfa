from django.db import models

class Vehicule(models.Model):
    TYPE_CHOICES = [
        ('moto',     'Moto'),
        ('voiture',  'Voiture'),
        ('camion',   'Camion'),
    ]

    marque          = models.CharField(max_length=50)
    modele          = models.CharField(max_length=50)
    immatriculation = models.CharField(max_length=20, unique=True)
    capacite        = models.IntegerField()
    type_vehicule   = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default='moto'
    )
    disponible      = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.marque} {self.modele} ({self.immatriculation})"

    class Meta:
        verbose_name        = "Véhicule"
        verbose_name_plural = "Véhicules"
        db_table            = "vehicules_vehicule"