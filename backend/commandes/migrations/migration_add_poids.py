# Migration générée manuellement
# Commande : python manage.py makemigrations && python manage.py migrate

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        # Remplace 'XXXX' par le numéro de ta dernière migration
        ('commandes', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='commande',
            name='poids',
            field=models.DecimalField(
                max_digits=6,
                decimal_places=2,
                default=1.00,
                help_text='Poids du colis en kg. ≤30kg → Moto, >30kg → Voiture. Camion = inter-dépôts uniquement.'
            ),
        ),
    ]