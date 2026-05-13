from django.db import models
from django.conf import settings

class Message(models.Model):
    TYPE_CHOICES = [
        ('envoye',  'Envoyé'),
        ('recu',    'Reçu'),
    ]

    expediteur   = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='messages_envoyes'
    )
    destinataire = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='messages_recus'
    )
    contenu    = models.TextField()
    lu         = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        db_table = 'chat_message'

    def __str__(self):
        return f"{self.expediteur} → {self.destinataire} : {self.contenu[:30]}"