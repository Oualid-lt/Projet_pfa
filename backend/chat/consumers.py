import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser

class ChatConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        user = self.scope['user']
        if isinstance(user, AnonymousUser) or not user.is_authenticated:
            await self.close()
            return

        other_id       = self.scope['url_route']['kwargs']['user_id']
        ids            = sorted([str(user.id), str(other_id)])
        self.room_name = f"chat_{ids[0]}_{ids[1]}"

        await self.channel_layer.group_add(self.room_name, self.channel_name)
        await self.accept()
        print(f"✅ WebSocket : {user.username} → room {self.room_name}")

    async def disconnect(self, close_code):
        if hasattr(self, 'room_name'):
            await self.channel_layer.group_discard(self.room_name, self.channel_name)

    async def receive(self, text_data):
        user    = self.scope['user']
        data    = json.loads(text_data)
        contenu = data.get('contenu', '').strip()
        other_id = self.scope['url_route']['kwargs']['user_id']

        if not contenu:
            return

        message = await self.sauvegarder_message(user.id, other_id, contenu)

        await self.channel_layer.group_send(
            self.room_name,
            {
                'type':            'chat_message',
                'id':              message.id,
                'contenu':         contenu,
                'expediteur_id':   user.id,
                'expediteur_nom':  f"{user.first_name} {user.last_name}",
                'expediteur_role': user.role,
                'date_envoi':      message.date_envoi.isoformat(),
            }
        )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps(event))

    @database_sync_to_async
    def sauvegarder_message(self, expediteur_id, destinataire_id, contenu):
        from .models import Message
        from utilisateur.models import User
        expediteur   = User.objects.get(id=expediteur_id)
        destinataire = User.objects.get(id=destinataire_id)
        return Message.objects.create(
            expediteur=expediteur,
            destinataire=destinataire,
            contenu=contenu
        )