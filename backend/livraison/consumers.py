import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from livraison.models import LivreurPosition
from commandes.models import Commande
from livreurs.models import Livreur


class TrackingConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        user = self.scope['user']

        if user.is_anonymous:
            await self.close()
            return

        self.groups_joined = []

        if user.role == 'admin' or getattr(user, 'is_staff', False):
            # ── Admin : voit tous les livreurs ──────────────────
            await self._join("admin_tracking")

        elif user.role == 'client':
            # ── Client : rejoint sa room privée ─────────────────
            await self._join(f"client_{user.id}")

        elif user.role == 'livreur':
            # ── Livreur : peut se connecter ──────────────────────
            # ✅ FIX : le livreur n'était pas accepté → aucun broadcast possible
            try:
                livreur = await self._get_livreur(user)
                self.livreur = livreur

                # Rejoint admin_tracking pour que l'admin voit sa position
                await self._join("admin_tracking")

                # Rejoint les rooms de ses clients en cours
                client_ids = await self._get_clients_en_cours(livreur)
                for client_id in client_ids:
                    await self._join(f"client_{client_id}")

            except Livreur.DoesNotExist:
                await self.close()
                return
        else:
            await self.close()
            return

        await self.accept()

    async def disconnect(self, close_code):
        for group in getattr(self, 'groups_joined', []):
            await self.channel_layer.group_discard(group, self.channel_name)

    async def receive(self, text_data):
        """
        ✅ FIX : Le livreur envoie sa position via WebSocket.
        Format attendu : { "lat": 33.123, "lng": -7.456 }
        Avant ce fix : aucun receive() n'existait → positions jamais broadcastées.
        """
        user = self.scope['user']
        if user.role != 'livreur':
            return

        try:
            data = json.loads(text_data)
            lat  = data.get('lat')
            lng  = data.get('lng')

            if lat is None or lng is None:
                return

            livreur = getattr(self, 'livreur', None)
            if livreur is None:
                livreur = await self._get_livreur(user)
                self.livreur = livreur

            # Sauvegarde en DB
            await self._save_position(livreur, lat, lng)

            payload = {
                "type"       : "position_update",
                "livreur_id" : livreur.id,
                "livreur_nom": f"{livreur.prenom} {livreur.nom}",
                "lat"        : lat,
                "lng"        : lng,
            }

            # ✅ Broadcast vers admin
            await self.channel_layer.group_send("admin_tracking", payload)

            # ✅ Broadcast vers chaque client en cours avec ce livreur
            commandes = await self._get_commandes_en_cours(livreur)
            for commande in commandes:
                await self.channel_layer.group_send(
                    f"client_{commande['client_id']}",
                    {
                        **payload,
                        "commande_id": commande['commande_id'],
                    }
                )

        except (json.JSONDecodeError, Exception):
            pass

    async def position_update(self, event):
        """Handler appelé quand le channel_layer pousse un message vers ce consumer."""
        await self.send(text_data=json.dumps({
            "livreur_id" : event["livreur_id"],
            "livreur_nom": event["livreur_nom"],
            "lat"        : event["lat"],
            "lng"        : event["lng"],
            "commande_id": event.get("commande_id"),
        }))

    # ── Helpers async ─────────────────────────────────────────────

    async def _join(self, group_name):
        await self.channel_layer.group_add(group_name, self.channel_name)
        self.groups_joined.append(group_name)

    @database_sync_to_async
    def _get_livreur(self, user):
        return Livreur.objects.get(user=user)

    @database_sync_to_async
    def _save_position(self, livreur, lat, lng):
        LivreurPosition.objects.update_or_create(
            livreur=livreur,
            defaults={'latitude': lat, 'longitude': lng}
        )

    @database_sync_to_async
    def _get_clients_en_cours(self, livreur):
        """Retourne la liste des user_id clients qui ont une commande en_cours."""
        return list(
            Commande.objects
            .filter(livreur=livreur, statut='en_cours')
            .select_related('client')
            .values_list('client__id', flat=True)
        )

    @database_sync_to_async
    def _get_commandes_en_cours(self, livreur):
        """Retourne [{commande_id, client_id}, ...] pour broadcast ciblé."""
        return list(
            Commande.objects
            .filter(livreur=livreur, statut='en_cours')
            .select_related('client')
            .values('id', 'client__id')
        )
        # → renvoie [{'id': 35, 'client__id': 7}, ...]
        # On remplace les clés pour clarté dans receive()