from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):

    ROLE_CHOICES = [
        ("client",  "Client"),
        ("admin",   "Administrateur"),
        ("livreur", "Livreur"),
    ]

    # Champs Django de base déjà inclus via AbstractUser :
    # - username, password, email
    # - first_name (prénom), last_name (nom)
    # - is_active, is_staff, is_superuser
    # - date_joined, last_login

    # ── Champs personnalisés ──────────────────────────────────────
    telephone = models.CharField(
        max_length=10,
        blank=True,
        null=True,
        verbose_name="Téléphone"
    )

    adresse = models.TextField(
        blank=True,
        null=True,
        verbose_name="Adresse"
    )

    date_de_naissence = models.DateField(
        blank=True,
        null=True,
        verbose_name="Date de naissance"
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="client",
        verbose_name="Rôle"
    )

    # ── Représentation lisible ────────────────────────────────────
    def __str__(self):
        return f"{self.username} ({self.role})"

    # ── Propriétés utiles ─────────────────────────────────────────
    @property
    def est_admin(self):
        return self.role == "admin"

    @property
    def est_livreur(self):
        return self.role == "livreur"

  

    class Meta:
        verbose_name = "Utilisateur"
        verbose_name_plural = "Utilisateurs"
        db_table = "utilisateur_user"   # nom exact de la table MySQL