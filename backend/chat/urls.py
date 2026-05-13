from django.urls import path
from .views import ConversationView, ContactsView, NonLusView

urlpatterns = [
    path('contacts/',           ContactsView.as_view(),          name='chat-contacts'),
    path('non-lus/',            NonLusView.as_view(),             name='chat-non-lus'),
    path('<int:user_id>/',      ConversationView.as_view(),       name='chat-conversation'),
]