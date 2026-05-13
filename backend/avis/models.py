from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator

class Avis(models.Model):
    # ── Relations ──────────────────────────────────────────────
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='avis_donnes'
    )
    livreur = models.ForeignKey(
        'livreurs.Livreur',
        on_delete=models.CASCADE,
        related_name='avis_recus'
    )
    commande = models.OneToOneField(
        'commandes.Commande',
        on_delete=models.CASCADE,
        related_name='avis'
    )

    # ── Champs ─────────────────────────────────────────────────
    note = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name="Note (1-5)"
    )
    commentaire = models.TextField(
        blank=True, null=True,
        verbose_name="Commentaire"
    )
    date_avis = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Avis #{self.id} — {self.client.username} → {self.livreur} : {self.note}⭐"

    class Meta:
        verbose_name        = "Avis"
        verbose_name_plural = "Avis"
        ordering            = ['-date_avis']
        db_table            = 'avis_avis'