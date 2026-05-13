import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createTrackingWebSocket, getAllPositions, getMyLivreurPosition } from '../services/api';

// ── Icône camion SVG ───────────────────────────────────────────
const truckIconSVG = (color = '#E8472A') => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 50" width="80" height="50">
  <defs>
    <filter id="glow">
      <feGaussianBlur stdDeviation="2" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect x="2" y="14" width="48" height="26" rx="4" fill="${color}" filter="url(#glow)"/>
  <rect x="50" y="20" width="24" height="20" rx="3" fill="${color}"/>
  <rect x="54" y="23" width="14" height="11" rx="2" fill="#ffffff" opacity="0.9"/>
  <rect x="4" y="11" width="44" height="5" rx="2" fill="#ffffff" opacity="0.3"/>
  <circle cx="16" cy="42" r="7" fill="#1a1a2e"/>
  <circle cx="16" cy="42" r="4" fill="#4a4a6a"/>
  <circle cx="16" cy="42" r="1.5" fill="#ffffff" opacity="0.6"/>
  <circle cx="58" cy="42" r="7" fill="#1a1a2e"/>
  <circle cx="58" cy="42" r="4" fill="#4a4a6a"/>
  <circle cx="58" cy="42" r="1.5" fill="#ffffff" opacity="0.6"/>
  <rect x="72" y="26" width="6" height="8" rx="2" fill="#FFF176" opacity="0.95"/>
  <line x1="2" y1="27" x2="50" y2="27" stroke="#ffffff" stroke-width="1" opacity="0.2"/>
</svg>`;

// ── Injecte Leaflet dynamiquement ──────────────────────────────
function loadLeaflet() {
  return new Promise((resolve) => {
    if (window.L) { resolve(); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = resolve;
    document.head.appendChild(script);
  });
}

// ── Composant carte Leaflet ────────────────────────────────────
function LeafletMap({ positions, selectedKey, role, myLivreur }) {
  const mapRef    = useRef(null);
  const mapObj    = useRef(null);
  const markers   = useRef({});
  const leafletOk = useRef(false);

  const makeTruckIcon = (L, color) => L.divIcon({
    html: truckIconSVG(color),
    className: '',
    iconSize:   [80, 50],
    iconAnchor: [40, 50],
    popupAnchor:[0, -50],
  });

  useEffect(() => {
    loadLeaflet().then(() => {
      if (!mapRef.current || mapObj.current) return;
      const L = window.L;
      const map = L.map(mapRef.current, { zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      mapObj.current = map;
      leafletOk.current = true;
    });
    return () => {
      if (mapObj.current) { mapObj.current.remove(); mapObj.current = null; }
    };
  }, []);

  useEffect(() => {
    if (!leafletOk.current || role !== 'admin') return;
    const L   = window.L;
    const map = mapObj.current;
    if (!map) return;

    const entries = Object.entries(positions);
    if (entries.length === 0) return;

    entries.forEach(([id, pos]) => {
      const isSelected = id === selectedKey;
      const color      = isSelected ? '#E8472A' : '#6366f1';
      const icon       = makeTruckIcon(L, color);

      // ✅ MODIFICATION : utilise pos.nom qui contient déjà le vrai nom
      const displayName = pos.nom || `Livreur #${id}`;

      if (markers.current[id]) {
        const m = markers.current[id];
        m.setLatLng([pos.lat, pos.lng]);
        m.setIcon(icon);
        m.getPopup()?.setContent(`<b>${displayName}</b><br/>${pos.lat?.toFixed(5)}, ${pos.lng?.toFixed(5)}`);
      } else {
        const m = L.marker([pos.lat, pos.lng], { icon })
          .addTo(map)
          .bindPopup(`<b>${displayName}</b><br/>${pos.lat?.toFixed(5)}, ${pos.lng?.toFixed(5)}`);
        markers.current[id] = m;
      }
    });

    if (selectedKey && positions[selectedKey]) {
      const p = positions[selectedKey];
      map.setView([p.lat, p.lng], 15, { animate: true, duration: 1 });
      markers.current[selectedKey]?.openPopup();
    } else {
      const first = entries[0][1];
      map.setView([first.lat, first.lng], 13, { animate: true });
    }
  }, [positions, selectedKey, role]);

  useEffect(() => {
    if (!leafletOk.current || role !== 'client' || !myLivreur) return;
    const L   = window.L;
    const map = mapObj.current;
    if (!map) return;

    const icon = makeTruckIcon(L, '#00D4AA');

    // ✅ MODIFICATION : affiche le vrai nom du livreur dans la popup
    const displayName = myLivreur.livreur_nom || myLivreur.nom || 'Votre livreur';

    if (markers.current['client']) {
      markers.current['client'].setLatLng([myLivreur.lat, myLivreur.lng]);
      markers.current['client'].setIcon(icon);
    } else {
      const m = L.marker([myLivreur.lat, myLivreur.lng], { icon })
        .addTo(map)
        .bindPopup(`<b>${displayName}</b><br/>En cours de livraison 🚚`)
        .openPopup();
      markers.current['client'] = m;
    }

    map.setView([myLivreur.lat, myLivreur.lng], 15, { animate: true, duration: 1.5 });
  }, [myLivreur, role]);

  return (
    <div style={{ position: 'relative', flex: 1, borderRadius: 14, overflow: 'hidden', minHeight: 360 }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%', minHeight: 360 }} />
      <style>{`
        @keyframes truckBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .leaflet-marker-icon {
          animation: truckBounce 2s ease-in-out infinite;
          filter: drop-shadow(0 6px 12px rgba(0,0,0,0.35));
          transition: all 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.3); }
        }
      `}</style>
    </div>
  );
}

// ── Composant principal ────────────────────────────────────────
function TrackingMap({ role, commandeId }) {
  const [positions, setPositions] = useState({});
  const [myLivreur, setMyLivreur] = useState(null);
  const [wsStatus, setWsStatus]   = useState('connecting');
  const [selected, setSelected]   = useState(null);
  const wsRef    = useRef(null);
  const retryRef = useRef(null);

  // ✅ MODIFICATION : fonction utilitaire pour extraire le vrai nom
  const getNom = (obj, id) =>
    obj?.livreur_nom ||
    obj?.nom ||
    obj?.name ||
    obj?.prenom_nom ||
    (obj?.prenom && obj?.nom_famille ? `${obj.prenom} ${obj.nom_famille}` : null) ||
    `Livreur #${id}`;

  const loadInitial = useCallback(async () => {
    try {
      if (role === 'admin') {
        const data = await getAllPositions();
        const posMap = {};
        data.forEach(p => {
          // ✅ MODIFICATION : getNom() cherche le nom dans tous les champs possibles
          posMap[p.livreur] = {
            lat:        p.latitude,
            lng:        p.longitude,
            nom:        getNom(p, p.livreur),
            updated_at: p.updated_at,
          };
        });
        setPositions(posMap);
        const first = Object.keys(posMap)[0];
        if (first) setSelected(first);
      } else if (role === 'client') {
        const data = await getMyLivreurPosition(commandeId);
        setMyLivreur(data);
      }
    } catch { /* pas de positions encore */ }
  }, [role, commandeId]);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  useEffect(() => {
    let ws;
    const connect = () => {
      ws = createTrackingWebSocket();
      wsRef.current = ws;
      ws.onopen  = () => setWsStatus('connected');
      ws.onclose = () => {
        setWsStatus('disconnected');
        retryRef.current = setTimeout(connect, 3000);
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (role === 'admin') {
            setPositions(prev => ({
              ...prev,
              [data.livreur_id]: {
                lat:        data.lat,
                lng:        data.lng,
                // ✅ MODIFICATION : getNom() sur les données WebSocket aussi
                nom:        getNom(data, data.livreur_id),
                updated_at: data.updated_at || new Date().toISOString(),
              },
            }));
          } else if (role === 'client') {
            if (!commandeId || data.commande_id === commandeId || !data.commande_id) {
              setMyLivreur(data);
            }
          }
        } catch { /* ignore */ }
      };
    };
    connect();
    return () => { clearTimeout(retryRef.current); ws?.close(); };
  }, [role, commandeId]);

  const tempsRelatif = (iso) => {
    if (!iso) return '—';
    const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
    if (diff < 60)   return `il y a ${diff}s`;
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)}min`;
    return new Date(iso).toLocaleTimeString('fr-FR');
  };

  const openInMaps = (lat, lng) =>
    `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;

  const livreursList = Object.entries(positions);
  const selectedKey  = selected || livreursList[0]?.[0];
  const selectedPos  = selectedKey ? positions[selectedKey] : null;

  return (
    <div style={s.container}>

      {/* ── Header ── */}
      <div style={s.header}>
        <div style={s.headerLeft}>
          <div style={s.truckIcon}>🚚</div>
          <div>
            <div style={s.headerTitle}>
              {role === 'admin' ? 'Tracking GPS — Livreurs en temps réel' : 'Suivre votre livreur'}
            </div>
            <div style={s.headerSub}>
              {role === 'admin'
                ? `${livreursList.length} livreur(s) actif(s)`
                // ✅ MODIFICATION : affiche le vrai nom dans le sous-titre client
                : myLivreur ? `${getNom(myLivreur, '')} — en cours` : 'En attente de position...'}
            </div>
          </div>
        </div>
        <div style={s.headerRight}>
          <span style={{ ...s.wsBadge, background: wsStatus === 'connected' ? '#d1fae522' : '#fee2e2', color: wsStatus === 'connected' ? '#10b981' : '#ef4444', border: `1px solid ${wsStatus === 'connected' ? '#10b98133' : '#ef444433'}` }}>
            <span style={{ ...s.wsDot, background: wsStatus === 'connected' ? '#10b981' : '#ef4444', animation: 'pulse 2s infinite' }} />
            {wsStatus === 'connected' ? 'Temps réel' : 'Reconnexion...'}
          </span>
          <button style={s.btnRefresh} onClick={loadInitial} title="Rafraîchir">🔄</button>
        </div>
      </div>

      {/* ── ADMIN ── */}
      {role === 'admin' && livreursList.length > 0 && (
        <div style={s.body}>
          <div style={s.sidebar}>
            <div style={s.sidebarTitle}>Livreurs actifs</div>
            {livreursList.map(([id, pos]) => (
              <div key={id}
                style={{ ...s.livreurCard, ...(selectedKey === id ? s.livreurCardActive : {}) }}
                onClick={() => setSelected(id)}>
                <div style={s.livreurCardLeft}>
                  <div style={{ ...s.dot, background: selectedKey === id ? '#E8472A' : '#10b981' }} />
                  <div>
                    {/* ✅ MODIFICATION : pos.nom contient déjà le vrai nom */}
                    <div style={s.livreurNom}>{pos.nom}</div>
                    <div style={s.livreurCoords}>{pos.lat?.toFixed(5)}, {pos.lng?.toFixed(5)}</div>
                    <div style={s.livreurTime}>⏱ {tempsRelatif(pos.updated_at)}</div>
                  </div>
                </div>
                <a href={openInMaps(pos.lat, pos.lng)} target="_blank" rel="noreferrer"
                  style={s.btnMap} onClick={e => e.stopPropagation()}>↗</a>
              </div>
            ))}

            {selectedPos && (
              <div style={s.infoBox}>
                <div style={s.infoRow}><span style={s.infoLabel}>Latitude</span><span style={s.infoVal}>{selectedPos.lat?.toFixed(6)}</span></div>
                <div style={s.infoRow}><span style={s.infoLabel}>Longitude</span><span style={s.infoVal}>{selectedPos.lng?.toFixed(6)}</span></div>
                <div style={s.infoRow}><span style={s.infoLabel}>Mise à jour</span><span style={s.infoVal}>{tempsRelatif(selectedPos.updated_at)}</span></div>
                <a href={openInMaps(selectedPos.lat, selectedPos.lng)} target="_blank" rel="noreferrer" style={s.btnOuvrir}>
                  Ouvrir Maps ↗
                </a>
              </div>
            )}
          </div>

          <LeafletMap positions={positions} selectedKey={selectedKey} role="admin" />
        </div>
      )}

      {/* ── CLIENT ── */}
      {role === 'client' && myLivreur && (
        <div style={s.body}>
          <div style={s.sidebar}>
            <div style={s.sidebarTitle}>Votre livreur</div>
            <div style={{ ...s.livreurCard, ...s.livreurCardActive }}>
              <div style={s.livreurCardLeft}>
                <div style={{ ...s.dot, background: '#00D4AA', boxShadow: '0 0 8px #00D4AA88' }} />
                <div>
                  {/* ✅ MODIFICATION : getNom() pour le client aussi */}
                  <div style={s.livreurNom}>{getNom(myLivreur, '')}</div>
                  <div style={s.livreurCoords}>{myLivreur.lat?.toFixed(5)}, {myLivreur.lng?.toFixed(5)}</div>
                  <div style={s.livreurTime}>⏱ {tempsRelatif(myLivreur.updated_at)}</div>
                </div>
              </div>
              <a href={openInMaps(myLivreur.lat, myLivreur.lng)} target="_blank" rel="noreferrer" style={s.btnMap}>↗</a>
            </div>

            {myLivreur.statut && (
              <div style={s.statutBox}>
                <span style={s.statutLabel}>Statut</span>
                <span style={{ ...s.statutBadge, background: myLivreur.statut === 'livre' ? '#d1fae522' : '#00D4AA22', color: myLivreur.statut === 'livre' ? '#10b981' : '#00D4AA', border: `1px solid ${myLivreur.statut === 'livre' ? '#10b98133' : '#00D4AA33'}` }}>
                  {myLivreur.statut === 'en_cours' ? '🚚 En cours de livraison' : myLivreur.statut === 'livre' ? '✅ Livré' : myLivreur.statut}
                </span>
              </div>
            )}

            <div style={s.infoBox}>
              <div style={s.infoRow}><span style={s.infoLabel}>Latitude</span><span style={s.infoVal}>{myLivreur.lat?.toFixed(6)}</span></div>
              <div style={s.infoRow}><span style={s.infoLabel}>Longitude</span><span style={s.infoVal}>{myLivreur.lng?.toFixed(6)}</span></div>
              <div style={s.infoRow}><span style={s.infoLabel}>Mise à jour</span><span style={s.infoVal}>{tempsRelatif(myLivreur.updated_at)}</span></div>
              <a href={openInMaps(myLivreur.lat, myLivreur.lng)} target="_blank" rel="noreferrer" style={s.btnOuvrir}>
                Ouvrir Maps ↗
              </a>
            </div>
          </div>

          <LeafletMap myLivreur={myLivreur} role="client" />
        </div>
      )}

      {/* ── EMPTY STATES ── */}
      {role === 'admin' && livreursList.length === 0 && (
        <div style={s.empty}>
          <div style={s.emptyIconWrap}>🗺️</div>
          <div style={s.emptyTitle}>Aucun livreur actif</div>
          <p style={s.emptyText}>Les livreurs apparaîtront ici dès qu'ils démarreront l'application Flutter</p>
          <button style={s.btnRetry} onClick={loadInitial}>🔄 Actualiser</button>
        </div>
      )}
      {role === 'client' && !myLivreur && (
        <div style={s.empty}>
          <div style={s.emptyIconWrap}>🚚</div>
          <div style={s.emptyTitle}>Position non disponible</div>
          <p style={s.emptyText}>Votre livreur n'a pas encore partagé sa position</p>
          <button style={s.btnRetry} onClick={loadInitial}>🔄 Actualiser</button>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.4); }
        }
      `}</style>
    </div>
  );
}

const s = {
  container:         { background: '#0f172a', borderRadius: 16, padding: 20, minHeight: 460 },
  header:            { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerLeft:        { display: 'flex', alignItems: 'center', gap: 12 },
  truckIcon:         { fontSize: 28, background: '#1e293b', borderRadius: 12, padding: '8px 10px' },
  headerTitle:       { fontWeight: 700, fontSize: 15, color: '#f1f5f9' },
  headerSub:         { fontSize: 12, color: '#64748b', marginTop: 3 },
  headerRight:       { display: 'flex', alignItems: 'center', gap: 8 },
  wsBadge:           { display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 },
  wsDot:             { width: 7, height: 7, borderRadius: '50%', flexShrink: 0 },
  btnRefresh:        { background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 14, color: '#94a3b8' },
  body:              { display: 'flex', gap: 14, height: 420 },
  sidebar:           { width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' },
  sidebarTitle:      { fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 },
  livreurCard:       { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 13px', background: '#1e293b', borderRadius: 10, cursor: 'pointer', border: '1.5px solid #334155', transition: 'all 0.15s' },
  livreurCardActive: { background: '#1e293b', borderColor: '#E8472A' },
  livreurCardLeft:   { display: 'flex', alignItems: 'flex-start', gap: 10 },
  dot:               { width: 9, height: 9, borderRadius: '50%', marginTop: 4, flexShrink: 0 },
  livreurNom:        { fontWeight: 600, fontSize: 13, color: '#f1f5f9' },
  livreurCoords:     { fontSize: 10, color: '#64748b', marginTop: 2, fontFamily: 'monospace' },
  livreurTime:       { fontSize: 10, color: '#475569', marginTop: 2 },
  btnMap:            { background: '#334155', border: 'none', borderRadius: 7, padding: '5px 9px', cursor: 'pointer', fontSize: 13, textDecoration: 'none', color: '#94a3b8', flexShrink: 0 },
  infoBox:           { background: '#1e293b', border: '1px solid #334155', borderRadius: 10, padding: '12px 14px', marginTop: 4 },
  infoRow:           { display: 'flex', justifyContent: 'space-between', marginBottom: 6 },
  infoLabel:         { fontSize: 11, color: '#475569', fontWeight: 600 },
  infoVal:           { fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' },
  btnOuvrir:         { display: 'block', textAlign: 'center', marginTop: 10, padding: '7px', background: '#E8472A', color: '#fff', borderRadius: 8, fontSize: 12, fontWeight: 600, textDecoration: 'none' },
  statutBox:         { display: 'flex', flexDirection: 'column', gap: 6, padding: '11px 13px', background: '#1e293b', borderRadius: 10, border: '1px solid #334155' },
  statutLabel:       { fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.07em' },
  statutBadge:       { padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, alignSelf: 'flex-start', marginTop: 2 },
  empty:             { textAlign: 'center', padding: '60px 20px' },
  emptyIconWrap:     { fontSize: 52, marginBottom: 14 },
  emptyTitle:        { fontWeight: 700, fontSize: 16, color: '#f1f5f9', marginBottom: 8 },
  emptyText:         { color: '#475569', fontSize: 13, marginBottom: 20, lineHeight: 1.6 },
  btnRetry:          { padding: '9px 22px', background: '#E8472A', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 600, cursor: 'pointer', fontSize: 13 },
};

export default TrackingMap;