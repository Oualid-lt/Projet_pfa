from rest_framework import viewsets, permissions
from .models import Ville, Entrepot
from .serializers import VilleSerializer, EntrepotSerializer

class VilleViewSet(viewsets.ModelViewSet):
    queryset           = Ville.objects.all()
    serializer_class   = VilleSerializer
    permission_classes = [permissions.IsAuthenticated]

class EntrepotViewSet(viewsets.ModelViewSet):
    queryset           = Entrepot.objects.all()
    serializer_class   = EntrepotSerializer
    permission_classes = [permissions.IsAuthenticated]