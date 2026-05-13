from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated

from livraison.models import Commande, LivreurPosition
from commandes.serializers import CommandeSerializer
from .models import Livreur
from .serializers import LivreurPositionSerializer


def get_livreurs_compatibles(poids, pour_ville=True):
    poids = float(poids)

    if pour_ville:
        if poids <= 30:
            type_requis = 'moto'
        else:
            type_requis = 'voiture'

        return Livreur.objects.filter(
            disponibilite=True,
            vehicule__isnull=False,
            vehicule__disponible=True,
            vehicule__type_vehicule=type_requis,
        ).select_related('vehicule')
    else:
        return Livreur.objects.filter(
            disponibilite=True,
            vehicule__isnull=False,
            vehicule__disponible=True,
            vehicule__type_vehicule='camion',
        ).select_related('vehicule')


class CommandeViewSet(viewsets.ModelViewSet):
    serializer_class   = CommandeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin' or user.is_staff:
            return Commande.objects.all()
        if user.role == 'livreur':
            try:
                livreur = Livreur.objects.get(user=user)
                return Commande.objects.filter(livreur=livreur)
            except Livreur.DoesNotExist:
                return Commande.objects.none()
        return Commande.objects.filter(client=user)

    @action(detail=False, methods=['get'], url_path='annulees')
    def commandes_annulees(self, request):
        user = request.user
        if user.role == 'admin' or user.is_staff:
            commandes = Commande.objects.filter(statut='annule')
        elif user.role == 'livreur':
            try:
                livreur = Livreur.objects.get(user=user)
                commandes = Commande.objects.filter(livreur=livreur, statut='annule')
            except Livreur.DoesNotExist:
                commandes = Commande.objects.none()
        else:
            commandes = Commande.objects.filter(client=user, statut='annule')
        serializer = self.get_serializer(commandes, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], url_path='livreurs-compatibles')
    def livreurs_compatibles(self, request, pk=None):
        commande   = self.get_object()
        poids      = float(commande.poids)
        pour_ville = commande.collecte_domicile or commande.livraison_domicile

        livreurs = get_livreurs_compatibles(poids, pour_ville=pour_ville)

        data = []
        for l in livreurs:
            data.append({
                'id':            l.id,
                'nom':           l.nom,
                'prenom':        l.prenom,
                'telephone':     l.telephone,
                'disponibilite': l.disponibilite,
                'vehicule': {
                    'id':              l.vehicule.id,
                    'marque':          l.vehicule.marque,
                    'modele':          l.vehicule.modele,
                    'type_vehicule':   l.vehicule.type_vehicule,
                    'immatriculation': l.vehicule.immatriculation,
                    'capacite':        l.vehicule.capacite,
                } if l.vehicule else None,
            })

        type_requis = 'camion' if not pour_ville else ('moto' if poids <= 30 else 'voiture')

        return Response({
            'poids':       poids,
            'pour_ville':  pour_ville,
            'type_requis': type_requis,
            'total':       len(data),
            'livreurs':    data,
        })

    @action(detail=False, methods=['post'], url_path='calculer-prix')
    def calculer_prix(self, request):
        entrepot_depart_id  = request.data.get('entrepot_depart_id')
        entrepot_arrivee_id = request.data.get('entrepot_arrivee_id')
        collecte_domicile   = request.data.get('collecte_domicile', False)
        livraison_domicile  = request.data.get('livraison_domicile', False)
        poids               = float(request.data.get('poids', 1))

        if not entrepot_depart_id or not entrepot_arrivee_id:
            return Response(
                {"error": "entrepot_depart_id et entrepot_arrivee_id requis."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            from entrepot.models import Entrepot
            from tarif.models import Tarif

            entrepot_depart  = Entrepot.objects.get(id=entrepot_depart_id)
            entrepot_arrivee = Entrepot.objects.get(id=entrepot_arrivee_id)

            tarif = Tarif.objects.get(
                ville_depart=entrepot_depart.ville,
                ville_arrivee=entrepot_arrivee.ville
            )

            prix_total = float(tarif.prix_base)
            if collecte_domicile:
                prix_total += float(tarif.prix_collecte_domicile)
            if livraison_domicile:
                prix_total += float(tarif.prix_livraison_domicile)

            pour_ville = collecte_domicile or livraison_domicile
            if not pour_ville:
                type_vehicule_requis = 'camion'
            elif poids <= 30:
                type_vehicule_requis = 'moto'
            else:
                type_vehicule_requis = 'voiture'

            LABELS = {
                'moto':    'Moto (≤ 30 kg)',
                'voiture': 'Voiture (> 30 kg)',
                'camion':  'Camion (inter-dépôts)'
            }

            return Response({
                "prix_base":               float(tarif.prix_base),
                "prix_collecte_domicile":  float(tarif.prix_collecte_domicile) if collecte_domicile else 0,
                "prix_livraison_domicile": float(tarif.prix_livraison_domicile) if livraison_domicile else 0,
                "prix_total":              prix_total,
                "poids":                   poids,
                "type_vehicule_requis":    type_vehicule_requis,
                "type_vehicule_label":     LABELS.get(type_vehicule_requis, type_vehicule_requis),
            })

        except Entrepot.DoesNotExist:
            return Response({"error": "Entrepôt introuvable."}, status=status.HTTP_404_NOT_FOUND)
        except Tarif.DoesNotExist:
            return Response({"error": "Aucun tarif configuré pour ce trajet."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def create(self, request, *args, **kwargs):
        data  = request.data.copy()
        poids = float(data.get('poids', 1))

        entrepot_depart_id  = data.get('entrepot_depart')
        entrepot_arrivee_id = data.get('entrepot_arrivee')
        collecte_domicile   = data.get('collecte_domicile', False)
        livraison_domicile  = data.get('livraison_domicile', False)

        if poids <= 0:
            return Response(
                {"error": "Le poids doit être supérieur à 0 kg."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if entrepot_depart_id and entrepot_arrivee_id:
            try:
                from entrepot.models import Entrepot
                from tarif.models import Tarif

                entrepot_depart  = Entrepot.objects.get(id=entrepot_depart_id)
                entrepot_arrivee = Entrepot.objects.get(id=entrepot_arrivee_id)
                tarif = Tarif.objects.get(
                    ville_depart=entrepot_depart.ville,
                    ville_arrivee=entrepot_arrivee.ville
                )
                prix_total = tarif.prix_base
                if collecte_domicile:
                    prix_total += tarif.prix_collecte_domicile
                if livraison_domicile:
                    prix_total += tarif.prix_livraison_domicile
                data['prix_total'] = float(prix_total)

            except Exception as e:
                return Response(
                    {"error": f"Erreur calcul prix : {str(e)}"},
                    status=status.HTTP_400_BAD_REQUEST
                )

        serializer = self.get_serializer(data=data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        commande = serializer.save()

        try:
            from paiement.models import Paiement
            import uuid
            Paiement.objects.create(
                commande=commande,
                client=request.user,
                montant=commande.prix_total,
                mode=data.get('mode_paiement', 'cash'),
                statut='en_attente',
                reference=f"PAY-{uuid.uuid4().hex[:8].upper()}"
            )
        except Exception as e:
            print(f"⚠️ Erreur création paiement : {e}")

        return Response(self.get_serializer(commande).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'], url_path='statut')
    def changer_statut(self, request, pk=None):
        commande        = self.get_object()
        nouveau_statut  = request.data.get('statut')
        STATUTS_VALIDES = ['en_attente', 'en_cours', 'livre', 'annule']

        if nouveau_statut not in STATUTS_VALIDES:
            return Response(
                {"error": f"Statut invalide. Choisir : {STATUTS_VALIDES}"},
                status=status.HTTP_400_BAD_REQUEST
            )
        if nouveau_statut == 'livre' and request.user.role != 'livreur':
            return Response({"error": "Seul le livreur peut livrer."}, status=status.HTTP_403_FORBIDDEN)
        if nouveau_statut == 'annule' and request.user.role not in ['admin', 'client']:
            return Response({"error": "Seul admin ou client peut annuler."}, status=status.HTTP_403_FORBIDDEN)

        commande.statut = nouveau_statut
        commande.save()
        return Response({"message": f"Statut mis à jour : {nouveau_statut}"}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch'], url_path='affecter')
    def affecter_livreur(self, request, pk=None):
        commande   = self.get_object()
        livreur_id = request.data.get('livreur_id')

        if not livreur_id:
            return Response({"error": "livreur_id requis."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            livreur = Livreur.objects.select_related('vehicule').get(id=livreur_id)
        except Livreur.DoesNotExist:
            return Response({"error": "Livreur introuvable."}, status=status.HTTP_404_NOT_FOUND)

        poids      = float(commande.poids)
        pour_ville = commande.collecte_domicile or commande.livraison_domicile

        if not livreur.vehicule:
            return Response(
                {"error": "Ce livreur n'a pas de véhicule assigné."},
                status=status.HTTP_400_BAD_REQUEST
            )

        type_vehicule = livreur.vehicule.type_vehicule

        if pour_ville:
            if type_vehicule == 'camion':
                return Response(
                    {"error": "❌ Le camion ne circule pas en ville. Choisissez une moto ou une voiture."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if poids <= 30 and type_vehicule != 'moto':
                return Response(
                    {"error": f"❌ Colis de {poids} kg (≤ 30 kg) : une moto est requise, pas une {type_vehicule}."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if poids > 30 and type_vehicule != 'voiture':
                return Response(
                    {"error": f"❌ Colis de {poids} kg (> 30 kg) : une voiture est requise, pas une {type_vehicule}."},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            if type_vehicule != 'camion':
                return Response(
                    {"error": f"❌ Transport inter-dépôts : seul le camion est autorisé, pas une {type_vehicule}."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if not livreur.disponibilite:
            return Response(
                {"error": "Ce livreur est indisponible."},
                status=status.HTTP_400_BAD_REQUEST
            )

        commande.livreur = livreur
        commande.statut  = 'en_cours'
        commande.save()

        LABELS = {'moto': 'Moto', 'voiture': 'Voiture', 'camion': 'Camion'}
        return Response({
            "message":  f"✅ Commande affectée à {livreur.prenom} {livreur.nom} ({LABELS.get(type_vehicule, type_vehicule)})",
            "livreur":  f"{livreur.prenom} {livreur.nom}",
            "vehicule": type_vehicule,
            "poids":    poids,
        }, status=status.HTTP_200_OK)


# ── Position GPS du livreur ────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_position(request):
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

    position, _ = LivreurPosition.objects.update_or_create(
        livreur=livreur,
        defaults={'latitude': latitude, 'longitude': longitude}
    )

    serializer = LivreurPositionSerializer(position)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_positions(request):
    """Retourne les positions de tous les livreurs — accessible admin uniquement."""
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