from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Tarif
from .serializers import TarifSerializer

class TarifViewSet(viewsets.ModelViewSet):
    queryset           = Tarif.objects.all()
    serializer_class   = TarifSerializer
    permission_classes = [permissions.IsAuthenticated]

    # ── Calculer prix dynamique ────────────────────────────────
    @action(detail=False, methods=['post'], url_path='calculer')
    def calculer_prix(self, request):
        ville_depart_id  = request.data.get('ville_depart_id')
        ville_arrivee_id = request.data.get('ville_arrivee_id')
        collecte_domicile  = request.data.get('collecte_domicile', False)
        livraison_domicile = request.data.get('livraison_domicile', False)

        if not ville_depart_id or not ville_arrivee_id:
            return Response({"error": "ville_depart_id et ville_arrivee_id requis."}, status=400)

        try:
            tarif = Tarif.objects.get(
                ville_depart_id=ville_depart_id,
                ville_arrivee_id=ville_arrivee_id
            )
        except Tarif.DoesNotExist:
            return Response({"error": "Aucun tarif trouvé pour ce trajet."}, status=404)

        prix_total = tarif.prix_base
        if collecte_domicile:
            prix_total += tarif.prix_collecte_domicile
        if livraison_domicile:
            prix_total += tarif.prix_livraison_domicile

        return Response({
            "prix_base":              float(tarif.prix_base),
            "prix_collecte_domicile": float(tarif.prix_collecte_domicile) if collecte_domicile else 0,
            "prix_livraison_domicile": float(tarif.prix_livraison_domicile) if livraison_domicile else 0,
            "prix_total":             float(prix_total),
        })