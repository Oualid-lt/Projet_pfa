from rest_framework import viewsets, generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .models import User
from .serializers import UserSerializer, RegisterSerializer, ProfileSerializer

class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and (
            request.user.role == 'admin' or request.user.is_staff
        )

class UserViewSet(viewsets.ModelViewSet):
    queryset           = User.objects.all()
    serializer_class   = UserSerializer
    permission_classes = [IsAdmin]

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        print(f"🗑️ Suppression user : {user.username} | role: {user.role}")

        if user.role == 'livreur':
            try:
                from livreurs.models import Livreur
                livreur = Livreur.objects.get(user=user)
                if livreur.vehicule:
                    livreur.vehicule.disponible = True
                    livreur.vehicule.save()
                    print(f"🚗 Véhicule {livreur.vehicule} libéré")
                livreur.delete()
                print(f"✅ Profil livreur supprimé")
            except Exception as e:
                print(f"⚠️ Erreur suppression livreur : {e}")

        user.delete()
        print(f"✅ User {user.username} supprimé de la BD")
        return Response(
            {"message": f"Utilisateur {user.username} supprimé avec succès."},
            status=status.HTTP_204_NO_CONTENT
        )

class RegisterView(generics.CreateAPIView):
    queryset           = User.objects.all()
    serializer_class   = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        print("\n📥 Données reçues par Django :")
        print(request.data)
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            print("\n❌ Erreurs de validation :")
            print(serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user = serializer.save()

        if user.role == 'livreur':
            from livreurs.models import Livreur
            Livreur.objects.create(
                user=user,
                nom=user.last_name    or '',
                prenom=user.first_name or '',
                telephone=user.telephone or '',
                disponibilite=True
            )
            print(f"✅ Profil livreur créé pour : {user.username}")

        print("\n✅ Utilisateur créé :", user.username)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '').strip()
        print(f"\n🔐 Tentative login : '{username}' / '{password}'")

        if not username or not password:
            return Response(
                {"error": "Username et mot de passe requis."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_obj = User.objects.get(username=username)
            print(f"👤 User trouvé : {user_obj.username}")
            print(f"🔑 Password en BD : {user_obj.password[:30]}")
            print(f"✅ Check password : {user_obj.check_password(password)}")
        except User.DoesNotExist:
            print("❌ User introuvable en BD")
            return Response(
                {"error": "Username ou mot de passe incorrect."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        user = authenticate(request, username=username, password=password)
        print(f"🔐 Authenticate résultat : {user}")

        if user is None:
            print("❌ Authenticate échoué")
            return Response(
                {"error": "Username ou mot de passe incorrect."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        refresh = RefreshToken.for_user(user)
        print(f"✅ Login réussi : {user.username} ({user.role})")

        return Response({
            "access":   str(refresh.access_token),
            "refresh":  str(refresh),
            "id":       user.id,           # ✅ ajouté pour le chat
            "username": user.username,
            "role":     user.role,
            "prenom":   user.first_name,
            "nom":      user.last_name,
            "email":    user.email,
        }, status=status.HTTP_200_OK)

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = ProfileSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        serializer = ProfileSerializer(
            request.user,
            data=request.data,
            partial=True
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        user         = request.user
        old_password = request.data.get('old_password', '')
        new_password = request.data.get('new_password', '')

        if not old_password or not new_password:
            return Response(
                {"error": "Ancien et nouveau mot de passe requis."},
                status=status.HTTP_400_BAD_REQUEST
            )
        if not user.check_password(old_password):
            return Response(
                {"error": "Ancien mot de passe incorrect."},
                status=status.HTTP_400_BAD_REQUEST
            )
        if len(new_password) < 8:
            return Response(
                {"error": "Nouveau mot de passe : min. 8 caractères."},
                status=status.HTTP_400_BAD_REQUEST
            )
        user.set_password(new_password)
        user.save()
        print(f"✅ Mot de passe changé : {user.username}")
        return Response(
            {"message": "Mot de passe modifié avec succès."},
            status=status.HTTP_200_OK
        )