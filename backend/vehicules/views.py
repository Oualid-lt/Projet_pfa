from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Vehicule
from .serializers import VehiculeSerializer

class VehiculeViewSet(viewsets.ModelViewSet):
    queryset           = Vehicule.objects.all()
    serializer_class   = VehiculeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Vehicule.objects.all()
        if user.role == 'livreur':
            try:
                return Vehicule.objects.filter(livreurs__user=user)
            except Exception:
                return Vehicule.objects.none()
        return Vehicule.objects.none()

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAdminUser()]
        return [permissions.IsAuthenticated()]

    # ── Véhicules disponibles ──────────────────────────────────
    @action(detail=False, methods=['get'], url_path='disponibles')
    def disponibles(self, request):
        vehicules = Vehicule.objects.filter(disponible=True)
        serializer = self.get_serializer(vehicules, many=True)
        return Response(serializer.data)

    # ── Assigner véhicule à livreur ────────────────────────────
    @action(detail=True, methods=['patch'], url_path='assigner')
    def assigner_livreur(self, request, pk=None):
        from livreurs.models import Livreur
        vehicule   = self.get_object()
        livreur_id = request.data.get('livreur_id')

        if not livreur_id:
            return Response(
                {"error": "livreur_id requis."},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            livreur = Livreur.objects.get(id=livreur_id)
        except Livreur.DoesNotExist:
            return Response(
                {"error": "Livreur introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        livreur.vehicule    = vehicule
        livreur.save()
        vehicule.disponible = False
        vehicule.save()

        return Response({
            "message": f"Véhicule assigné à {livreur.prenom} {livreur.nom}"
        }, status=status.HTTP_200_OK)

    # ── Retirer livreur d'un véhicule ✅ ───────────────────────
    @action(detail=True, methods=['patch'], url_path='retirer')
    def retirer_livreur(self, request, pk=None):
        from livreurs.models import Livreur
        vehicule = self.get_object()
        Livreur.objects.filter(vehicule=vehicule).update(vehicule=None)
        vehicule.disponible = True
        vehicule.save()
        return Response(
            {"message": "Livreur retiré du véhicule."},
            status=status.HTTP_200_OK
        )