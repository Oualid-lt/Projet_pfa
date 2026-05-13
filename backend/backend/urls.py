from django.contrib import admin
from django.urls import path, include
from django.http import HttpResponse
from rest_framework_simplejwt.views import TokenRefreshView
from django.conf import settings
from django.conf.urls.static import static

def home(request):
    return HttpResponse("<h1>Backend Django PFA Livraison 🚀</h1>")

urlpatterns = [
    path('', home),
    path('admin/', admin.site.urls),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='refresh'),
    path('api/', include('utilisateur.urls')),
    path('api/commandes/', include('commandes.urls')),
    path('api/livreurs/',  include('livreurs.urls')),
    path('api/vehicules/', include('vehicules.urls')),
    path('api/livraison/', include('livraison.urls')),
    path('api/chat/',      include('chat.urls')),  
    path('api/avis/', include('avis.urls')),    
    path('api/entrepots/', include('entrepot.urls')),
    path('api/tarifs/',    include('tarif.urls')), 
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)