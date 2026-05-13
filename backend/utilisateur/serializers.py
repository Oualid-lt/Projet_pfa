from rest_framework import serializers
from utilisateur.models import User
import re

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id', 'username', 'first_name', 'last_name',
            'email', 'role', 'telephone', 'adresse', 'date_de_naissence'
        ]

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            'username', 'first_name', 'last_name',
            'email', 'password', 'role',
            'telephone', 'adresse', 'date_de_naissence'
        ]

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            prenom = value.split('_')[0].rstrip('0123456789')
            role   = value.split('_')[-1] if '_' in value else 'client'
            import random
            value = f"{prenom}{random.randint(10, 9999)}_{role}"
        return value

    def validate_telephone(self, value):
        clean = value.replace(' ', '')
        if not re.match(r'^0[5-7]\d{8}$', clean):
            raise serializers.ValidationError(
                "Format invalide. Utilisez 06XXXXXXXX ou 07XXXXXXXX"
            )
        return clean

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

# ── Profil ─────────────────────────────────────────────────────
class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id', 'username', 'first_name', 'last_name',
            'email', 'role', 'telephone', 'adresse', 'date_de_naissence'
        ]
        # username et role non modifiables
        read_only_fields = ['id', 'username', 'role']

    def validate_telephone(self, value):
        clean = value.replace(' ', '')
        if not re.match(r'^0[5-7]\d{8}$', clean):
            raise serializers.ValidationError(
                "Format invalide. Utilisez 06XXXXXXXX ou 07XXXXXXXX"
            )
        return clean