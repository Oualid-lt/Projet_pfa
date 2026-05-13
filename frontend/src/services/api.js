import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const PUBLIC_URLS = ['/register/', '/login/', '/auth/refresh/'];

// ── Intercepteur REQUEST : ajoute le token ─────────────────────
api.interceptors.request.use((config) => {
  const isPublic = PUBLIC_URLS.some(url => config.url?.includes(url));
  if (!isPublic) {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// ── Intercepteur RESPONSE : rafraîchit le token si 401 ─────────
api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          localStorage.clear();
          window.location.href = '/login';
          return Promise.reject(error);
        }

        const res = await axios.post(
          `${API_URL}/auth/refresh/`,
          { refresh: refreshToken }
        );

        const newAccessToken = res.data.access;
        localStorage.setItem('access_token', newAccessToken);
        console.log('✅ Token rafraîchi !');

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);

      } catch (refreshError) {
        console.log('❌ Refresh token expiré → retour login');
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// ── Auth ───────────────────────────────────────────────────────
export const registerUser = async (userData) => {
  const response = await api.post('/register/', userData);
  return response;
};

export const loginUser = async (credentials) => {
  const response = await api.post('/login/', credentials);
  return response;
};

// ── Utilisateurs ───────────────────────────────────────────────
export const getClients = async () => {
  const response = await api.get('/users/');
  return response.data;
};

// ── Profil ─────────────────────────────────────────────────────
export const getProfile = async () => {
  const response = await api.get('/profile/');
  return response;
};

export const updateProfile = async (data) => {
  const response = await api.put('/profile/', data);
  return response;
};

export const changePassword = async (data) => {
  const response = await api.patch('/profile/', data);
  return response;
};

// ── Commandes ──────────────────────────────────────────────────
export const getCommandes = async () => {
  const response = await api.get('/commandes/');
  return response.data;
};

export const createCommande = async (data) => {
  const response = await api.post('/commandes/', data);
  return response.data;
};

export const deleteCommande = async (id) => {
  const response = await api.delete(`/commandes/${id}/`);
  return response.data;
};

// ── Livreur ────────────────────────────────────────────────────
export const getMonProfilLivreur = async () => {
  const response = await api.get('/livreurs/mon-profil/');
  return response.data;
};

export const changerDisponibilite = async () => {
  const response = await api.patch('/livreurs/disponibilite/');
  return response.data;
};

export const getCommandesDisponibles = async () => {
  const response = await api.get('/commandes/disponibles/');
  return response.data;
};

export const prendreCommande = async (id) => {
  const response = await api.patch(`/commandes/${id}/prendre/`);
  return response.data;
};

export const changerStatut = async (id, statut) => {
  const response = await api.patch(`/commandes/${id}/statut/`, { statut });
  return response.data;
};

// ── Véhicules ──────────────────────────────────────────────────
export const getVehicules = async () => {
  const response = await api.get('/vehicules/');
  return response.data;
};

export const getMonVehicule = async () => {
  const response = await api.get('/vehicules/');
  return response.data;
};

export const getVehiculesDisponibles = async () => {
  const response = await api.get('/vehicules/disponibles/');
  return response.data;
};

export const createVehicule = async (data) => {
  const response = await api.post('/vehicules/', data);
  return response.data;
};

export const deleteVehicule = async (id) => {
  const response = await api.delete(`/vehicules/${id}/`);
  return response.data;
};

export const assignerVehicule = async (vehiculeId, livreurId) => {
  const response = await api.patch(`/vehicules/${vehiculeId}/assigner/`, {
    livreur_id: livreurId
  });
  return response.data;
};

// ── Admin ──────────────────────────────────────────────────────
export const affecterLivreur = async (commandeId, livreurId) => {
  const response = await api.patch(
    `/commandes/${commandeId}/affecter/`,
    { livreur_id: livreurId }
  );
  return response.data;
};

export const getTousLivreurs = async () => {
  const response = await api.get('/livreurs/');
  return response.data;
};

// ── Chat ───────────────────────────────────────────────────────
export const getContacts = async () => {
  const response = await api.get('/chat/contacts/');
  return response.data;
};

export const getConversations = async () => {
  const response = await api.get('/chat/conversations/');
  return response.data;
};

export const getHistorique = async (userId) => {
  const response = await api.get(`/chat/historique/${userId}/`);
  return response.data;
};

// ── Avis ───────────────────────────────────────────────────────
export const creerAvis = async (data) => {
  const response = await api.post('/avis/', data);
  return response.data;
};

export const getMesAvis = async () => {
  const response = await api.get('/avis/');
  return response.data;
};

export const getMesStats = async () => {
  const response = await api.get('/avis/mes-stats/');
  return response.data;
};

export const getStatsLivreur = async (livreurId) => {
  const response = await api.get(`/avis/stats-livreur/${livreurId}/`);
  return response.data;
};

export const getTousAvis = async () => {
  const response = await api.get('/avis/');
  return response.data;
};

// ── Tracking GPS ───────────────────────────────────────────────
export const getAllPositions = async () => {
  const response = await api.get('/livraison/position/all/');
  return response.data;
};

// ✅ MODIFIÉ : récupère la position du livreur d'une commande spécifique
export const getMyLivreurPosition = async (commandeId) => {
  const response = await api.get(`/livreurs/position-commande/${commandeId}/`);
  return response.data;
};

// ── WebSocket Tracking ─────────────────────────────────────────
export const createTrackingWebSocket = () => {
  const token = localStorage.getItem('access_token');
  return new WebSocket(`ws://localhost:8000/ws/tracking/?token=${token}`);
};

export default api;