from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from livraison.models import Commande, LivreurPosition
from commandes.serializers import CommandeSerializer
from .models import Livreur
from .serializers import LivreurSerializer, LivreurPositionSerializer


# ── Helpers ────────────────────────────────────────────────────────────────

def get_livreurs_compatibles(poids, pour_ville=True):
    poids = float(poids)
    if pour_ville:
        type_requis = 'moto' if poids <= 30 else 'voiture'
    else:
        type_requis = 'camion'
    return Livreur.objects.filter(
        disponibilite=True,
        vehicule__isnull=False,
        vehicule__disponible=True,
        vehicule__type_vehicule=type_requis,
    ).select_related('vehicule')


def broadcast_position(livreur, lat, lng):
    """
    ✅ NOUVEAU : Broadcast WebSocket depuis une vue HTTP (update_position).
    Envoie la position vers admin_tracking + rooms clients en cours.
    """
    channel_layer = get_channel_layer()

    payload = {
        "type"       : "position_update",
        "livreur_id" : livreur.id,
        "livreur_nom": f"{livreur.prenom} {livreur.nom}",
        "lat"        : float(lat),
        "lng"        : float(lng),
    }

    # → Admin
    async_to_sync(channel_layer.group_send)("admin_tracking", payload)

    # → Clients qui ont une commande en_cours avec ce livreur
    commandes = Commande.objects.filter(
        livreur=livreur,
        statut='en_cours'
    ).select_related('client')

    for commande in commandes:
        async_to_sync(channel_layer.group_send)(
            f"client_{commande.client.id}",
            {**payload, "commande_id": commande.id}
        )


# ── ViewSet Livreur ────────────────────────────────────────────────────────

class LivreurViewSet(viewsets.ModelViewSet):
    queryset           = Livreur.objects.all().select_related('vehicule', 'user')
    serializer_class   = LivreurSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='mon-profil')
    def mon_profil(self, request):
        try:
            livreur    = Livreur.objects.select_related('vehicule', 'user').get(user=request.user)
            serializer = LivreurSerializer(livreur)
            return Response(serializer.data)
        except Livreur.DoesNotExist:
            return Response(
                {"error": "Aucun profil livreur associé."},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=False, methods=['patch'], url_path='disponibilite')
    def disponibilite(self, request):
        try:
            livreur              = Livreur.objects.get(user=request.user)
            livreur.disponibilite = not livreur.disponibilite
            livreur.save()
            return Response({
                "disponibilite": livreur.disponibilite,
                "message"      : "Disponibilité mise à jour."
            })
        except Livreur.DoesNotExist:
            return Response(
                {"error": "Aucun profil livreur associé."},
                status=status.HTTP_404_NOT_FOUND
            )


# ── Vues GPS ───────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_position(request):
    """
    Appelé par l'app Flutter livreur pour envoyer sa position GPS.
    ✅ FIX : maintenant broadcast aussi via WebSocket vers admin + clients.
    """
    try:
        livreur = Livreur.objects.get(user=request.user)
    except Livreur.DoesNotExist:
        return Response(
            {"error": "Aucun livreur associé à cet utilisateur."},
            status=status.HTTP_404_NOT_FOUND
        )

    latitude  = request.data.get('latitude')
    longitude = request.data.get('longitude')

    if latitude is None or longitude is None:
        return Response(
            {"error": "latitude et longitude sont requis."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Sauvegarde en DB
    position, _ = LivreurPosition.objects.update_or_create(
        livreur=livreur,
        defaults={'latitude': latitude, 'longitude': longitude}
    )

    # ✅ Broadcast WebSocket (admin + clients concernés)
    try:
        broadcast_position(livreur, latitude, longitude)
    except Exception as e:
        # Ne pas bloquer la réponse si le channel layer a un problème
        print(f"⚠️ WebSocket broadcast error: {e}")

    serializer = LivreurPositionSerializer(position)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_positions(request):
    """Retourne les positions de tous les livreurs — admin uniquement."""
    if request.user.role != 'admin' and not request.user.is_staff:
        return Response(
            {"error": "Accès réservé aux administrateurs."},
            status=status.HTTP_403_FORBIDDEN
        )
    positions  = LivreurPosition.objects.select_related('livreur').all()
    serializer = LivreurPositionSerializer(positions, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_my_livreur_position(request):
    """Retourne la position GPS du livreur connecté."""
    try:
        livreur  = Livreur.objects.get(user=request.user)
        position = LivreurPosition.objects.get(livreur=livreur)
    except Livreur.DoesNotExist:
        return Response(
            {"error": "Aucun livreur associé à cet utilisateur."},
            status=status.HTTP_404_NOT_FOUND
        )
    except LivreurPosition.DoesNotExist:
        return Response(
            {"error": "Aucune position enregistrée pour ce livreur."},
            status=status.HTTP_404_NOT_FOUND
        )
    serializer = LivreurPositionSerializer(position)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_position_par_commande(request, commande_id):
    """
    ✅ NOUVEAU : Retourne la position du livreur assigné à une commande.
    Appelé par le client React via /api/livreurs/position-commande/{commande_id}/
    Avant ce fix : l'endpoint n'existait pas → 404 systématique côté client.
    """
    # Sécurité : seul le client propriétaire de la commande peut accéder
    try:
        commande = Commande.objects.select_related(
            'livreur', 'client'
        ).get(
            id=commande_id,
            client=request.user,
            statut='en_cours'
        )
    except Commande.DoesNotExist:
        return Response(
            {"error": "Commande introuvable ou non en cours."},
            status=status.HTTP_404_NOT_FOUND
        )

    livreur = commande.livreur
    if not livreur:
        return Response(
            {"error": "Aucun livreur assigné à cette commande."},
            status=status.HTTP_404_NOT_FOUND
        )

    try:
        position = LivreurPosition.objects.get(livreur=livreur)
    except LivreurPosition.DoesNotExist:
        return Response(
            {"error": "Le livreur n'a pas encore partagé sa position."},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response({
        "lat"        : float(position.latitude),
        "lng"        : float(position.longitude),
        "livreur_nom": f"{livreur.prenom} {livreur.nom}",
        "livreur_id" : livreur.id,
        "commande_id": commande.id,
        "statut"     : commande.statut,
        "updated_at" : position.updated_at.isoformat(),
    }, status=status.HTTP_200_OK)