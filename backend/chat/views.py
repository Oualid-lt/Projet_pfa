from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from django.db.models import Q
from .models import Message
from .serializers import MessageSerializer
from utilisateur.models import User

class ConversationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        messages = Message.objects.filter(
            Q(expediteur=request.user, destinataire_id=user_id) |
            Q(expediteur_id=user_id, destinataire=request.user)
        ).order_by('created_at')

        messages.filter(destinataire=request.user, lu=False).update(lu=True)
        serializer = MessageSerializer(messages, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request, user_id):
        try:
            destinataire = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "Utilisateur introuvable."}, status=status.HTTP_404_NOT_FOUND)

        contenu = request.data.get('contenu', '').strip()
        if not contenu:
            return Response({"error": "Message vide."}, status=status.HTTP_400_BAD_REQUEST)

        message = Message.objects.create(
            expediteur=request.user,
            destinataire=destinataire,
            contenu=contenu
        )
        serializer = MessageSerializer(message, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ContactsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        contacts_ids = set()

        if user.role == 'admin':
            from commandes.models import Commande

            # ✅ Livreurs : toujours visibles
            livreurs = User.objects.filter(role='livreur')
            for liv in livreurs:
                contacts_ids.add(liv.id)

            # ✅ Clients : seulement ceux avec commandes EN COURS ou EN ATTENTE
            commandes = Commande.objects.filter(
                statut__in=['en_cours', 'en_attente'],
                livreur__isnull=False
            ).select_related('client')

            for cmd in commandes:
                if cmd.client:
                    contacts_ids.add(cmd.client.id)

            contacts = User.objects.filter(id__in=contacts_ids).exclude(id=user.id)

        elif user.role == 'client':
            from commandes.models import Commande

            # Seulement commandes EN COURS ou EN ATTENTE
            commandes = Commande.objects.filter(
                client=user,
                livreur__isnull=False,
                statut__in=['en_cours', 'en_attente']
            ).select_related('livreur')

            for cmd in commandes:
                if cmd.livreur and cmd.livreur.user:
                    contacts_ids.add(cmd.livreur.user.id)
                    if cmd.livreur.vehicule:
                        admin = User.objects.filter(role='admin').first()
                        if admin:
                            contacts_ids.add(admin.id)

            contacts = User.objects.filter(id__in=contacts_ids)

        elif user.role == 'livreur':
            from commandes.models import Commande
            from livreurs.models import Livreur

            try:
                livreur = Livreur.objects.get(user=user)

                commandes = Commande.objects.filter(
                    livreur=livreur,
                    statut__in=['en_cours', 'en_attente']
                ).select_related('client')

                for cmd in commandes:
                    if cmd.client:
                        contacts_ids.add(cmd.client.id)

                if livreur.vehicule:
                    admin = User.objects.filter(role='admin').first()
                    if admin:
                        contacts_ids.add(admin.id)

            except Livreur.DoesNotExist:
                pass

            contacts = User.objects.filter(id__in=contacts_ids)

        else:
            contacts = User.objects.none()

        data = []
        for contact in contacts:
            non_lus = Message.objects.filter(
                expediteur=contact,
                destinataire=user,
                lu=False
            ).count()

            dernier_msg = Message.objects.filter(
                Q(expediteur=user, destinataire=contact) |
                Q(expediteur=contact, destinataire=user)
            ).order_by('-created_at').first()

            data.append({
                'id':               contact.id,
                'nom':              f"{contact.first_name} {contact.last_name}".strip() or contact.username,
                'username':         contact.username,
                'role':             contact.role,
                'non_lus':          non_lus,
                'dernier_msg':      dernier_msg.contenu[:40] if dernier_msg else None,
                'dernier_msg_time': dernier_msg.created_at.isoformat() if dernier_msg else None,
            })

        data.sort(key=lambda x: x['dernier_msg_time'] or '', reverse=True)
        return Response(data)


class NonLusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        count = Message.objects.filter(destinataire=request.user, lu=False).count()
        return Response({"non_lus": count})