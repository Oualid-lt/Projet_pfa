from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.views import APIView
from django.db.models import Avg, Count
from .models import Avis
from .serializers import AvisSerializer
from livreurs.models import Livreur

class AvisViewSet(viewsets.ModelViewSet):
    serializer_class   = AvisSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names  = ['get', 'post', 'delete']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin' or user.is_staff:
            return Avis.objects.all()
        if user.role == 'livreur':
            try:
                livreur = Livreur.objects.get(user=user)
                return Avis.objects.filter(livreur=livreur)
            except Livreur.DoesNotExist:
                return Avis.objects.none()
        # Client voit ses avis donnés
        return Avis.objects.filter(client=user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data,
            context={'request': request}
        )
        if not serializer.is_valid():
            print("❌ Erreurs avis:", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    # ── Stats d'un livreur ─────────────────────────────────────
    @action(detail=False, methods=['get'], url_path='stats-livreur/(?P<livreur_id>[^/.]+)')
    def stats_livreur(self, request, livreur_id=None):
        try:
            livreur = Livreur.objects.get(id=livreur_id)
        except Livreur.DoesNotExist:
            return Response({"error": "Livreur introuvable."}, status=404)

        avis   = Avis.objects.filter(livreur=livreur)
        stats  = avis.aggregate(
            moyenne=Avg('note'),
            total=Count('id')
        )
        repartition = {}
        for i in range(1, 6):
            repartition[f"{i}_etoiles"] = avis.filter(note=i).count()

        return Response({
            "livreur_nom": f"{livreur.prenom} {livreur.nom}",
            "moyenne":     round(stats['moyenne'] or 0, 1),
            "total":       stats['total'],
            "repartition": repartition,
            "avis":        AvisSerializer(avis, many=True).data
        })

    # ── Mes stats (livreur connecté) ───────────────────────────
    @action(detail=False, methods=['get'], url_path='mes-stats')
    def mes_stats(self, request):
        try:
            livreur = Livreur.objects.get(user=request.user)
        except Livreur.DoesNotExist:
            return Response({"error": "Profil livreur introuvable."}, status=404)

        avis  = Avis.objects.filter(livreur=livreur)
        stats = avis.aggregate(moyenne=Avg('note'), total=Count('id'))
        repartition = {}
        for i in range(1, 6):
            repartition[f"{i}_etoiles"] = avis.filter(note=i).count()

        return Response({
            "moyenne":     round(stats['moyenne'] or 0, 1),
            "total":       stats['total'],
            "repartition": repartition,
            "avis":        AvisSerializer(avis, many=True).data
        })