import os
import django
import getpass
import random

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from utilisateur.models import User

ROLES = ["admin", "livreur"]

def generer_username(prenom: str, role: str) -> str:
    nombre = random.randint(10, 999)
    return f"{prenom.lower()}{nombre}_{role}"

def afficher_tous_users():
    print("\n📋 Liste de tous les utilisateurs :")
    print("-" * 60)
    for u in User.objects.all():
        print(f"  👤 {u.username} | role: {getattr(u, 'role', '?')} | is_staff: {u.is_staff} | is_superuser: {u.is_superuser}")
    print("-" * 60)

def corriger_permissions_admin():
    """
    ✅ FIX : Met is_staff=True et is_superuser=True
    sur tous les users qui ont role='admin'
    """
    admins = User.objects.filter(role='admin')
    if not admins.exists():
        print("⚠️  Aucun utilisateur avec role='admin' trouvé.")
        return
    for u in admins:
        u.is_staff     = True
        u.is_superuser = True
        u.save()
        print(f"✅ Permissions corrigées pour : {u.username}")

def creer_utilisateur_complet():
    print("\n--- 🔧 Création d'un utilisateur ---")

    prenom    = input("👤 Prénom : ").strip()
    nom       = input("👤 Nom : ").strip()
    email     = input("📧 Email : ").strip()
    telephone = input("📱 Téléphone : ").strip()
    adresse   = input("🏠 Adresse : ").strip()
    date_n    = input("📅 Date de naissance (AAAA-MM-JJ) : ").strip()
    password  = getpass.getpass("🔒 Mot de passe : ")

    print("\n🎭 Rôles disponibles :")
    for i, r in enumerate(ROLES, 1):
        print(f"  {i}. {r}")

    choix = input("Choisir le numéro du rôle : ").strip()

    try:
        role = ROLES[int(choix) - 1]
    except (ValueError, IndexError):
        print("❌ Choix invalide.")
        return

    username = generer_username(prenom, role)
    print(f"\n🔑 Username généré : {username}")

    try:
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )

        user.first_name       = prenom
        user.last_name        = nom
        user.telephone        = telephone
        user.adresse          = adresse
        user.date_de_naissence = date_n
        user.role             = role

        # ✅ FIX PRINCIPAL : si role=admin → activer is_staff et is_superuser
        if role == 'admin':
            user.is_staff     = True
            user.is_superuser = True
            print("🛡️  Permissions admin activées (is_staff=True, is_superuser=True)")

        user.save()

        print("\n✅ Utilisateur créé avec succès !")
        print(f"   Username     : {user.username}")
        print(f"   Rôle         : {user.role}")
        print(f"   is_staff     : {user.is_staff}")
        print(f"   is_superuser : {user.is_superuser}")

    except Exception as e:
        print(f"\n❌ Erreur : {e}")

if __name__ == "__main__":
    print("\n========================================")
    print("   🚚 DelivTrack — Gestion des comptes")
    print("========================================")

    # ✅ FIX AUTOMATIQUE au démarrage : corriger les admins existants
    print("\n🔧 Correction automatique des permissions admin existants...")
    corriger_permissions_admin()

    # Afficher tous les users
    afficher_tous_users()

    # Créer un nouvel utilisateur
    print("\nVoulez-vous créer un nouvel utilisateur ? (o/n) : ", end="")
    choix = input().strip().lower()
    if choix == 'o':
        creer_utilisateur_complet()
        afficher_tous_users()
    else:
        print("👋 Au revoir !")