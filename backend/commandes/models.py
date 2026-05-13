from django.db import models
from django.conf import settings


class Commande(models.Model):
    STATUT_CHOICES = [
        ('en_attente', 'En attente'),
        ('en_cours',   'En cours'),
        ('livre',      'Livré'),
        ('annule',     'Annulé'),
    ]

    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='commandes'
    )
    livreur = models.ForeignKey(
        'livreurs.Livreur',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='commandes_assignees'
    )

    # ── Entrepôts ──────────────────────────────────────────────
    entrepot_depart = models.ForeignKey(
        'entrepot.Entrepot', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='commandes_depart'
    )
    entrepot_arrivee = models.ForeignKey(
        'entrepot.Entrepot', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='commandes_arrivee'
    )

    # ── Champs colis ────────────────────────────────────────────
    description       = models.TextField(default='')
    adresse_livraison = models.TextField(default='')
    prix_total        = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    # ✅ NOUVEAU : poids du colis en kg
    poids = models.DecimalField(
        max_digits=6, decimal_places=2,
        default=1.00,
        help_text="Poids du colis en kg. ≤30kg → Moto, >30kg → Voiture. Camion = inter-dépôts uniquement."
    )

    # ── Options livraison ───────────────────────────────────────
    collecte_domicile  = models.BooleanField(default=False)
    livraison_domicile = models.BooleanField(default=False)
    adresse_collecte   = models.CharField(max_length=255, null=True, blank=True)

    statut = models.CharField(
        max_length=20,
        choices=STATUT_CHOICES,
        default='en_attente'
    )

    date_creation    = models.DateTimeField(auto_now_add=True)
    date_mise_a_jour = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Commande #{self.id} - {self.client.username} - {self.statut} - {self.poids}kg"

    def get_type_vehicule_requis(self):
        """
        Retourne le type de véhicule requis pour la collecte/livraison en ville.
        - Camion  : jamais en ville, uniquement inter-dépôts
        - Voiture : poids > 30 kg
        - Moto    : poids <= 30 kg
        """
        if float(self.poids) <= 30:
            return 'moto'
        return 'voiture'

    class Meta:
        verbose_name        = "Commande"
        verbose_name_plural = "Commandes"
        ordering            = ['-date_creation']
        db_table            = 'commandes_commande'