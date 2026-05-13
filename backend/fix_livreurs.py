import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from utilisateur.models import User
from livreurs.models import Livreur

users = User.objects.filter(role='livreur')
print("Nombre livreurs:", users.count())

for u in users:
    print(u.id, u.username)
    obj, created = Livreur.objects.get_or_create(
        user=u,
        defaults={
            'nom': u.last_name or '',
            'prenom': u.first_name or '',
            'telephone': u.telephone or '',
            'disponibilite': True,
        }
    )
    print("Cree" if created else "Existe", ":", obj.id)