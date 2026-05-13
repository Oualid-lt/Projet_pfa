import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getProfile, updateProfile, changePassword } from '../services/api';
import Chat from '../components/chat';
import TrackingMap from '../components/TrackingMap';

const DARK = {
  bg:'#0A0C14', surface:'#10131F', card:'#151929', border:'#1E2436',
  accent:'#E8472A', accentSoft:'#E8472A18',
  teal:'#00D4AA', tealSoft:'#00D4AA15',
  gold:'#F5A623', goldSoft:'#F5A62315',
  text:'#F0F2FF', textSub:'#B0B8D4', muted:'#6B7194',
  success:'#2ECC71', successSoft:'#2ECC7115',
  warning:'#F39C12', danger:'#E74C3C', dangerSoft:'#E74C3C15',
  info:'#4A90D9', infoSoft:'#4A90D915',
  shadow:'rgba(0,0,0,0.4)',
};
const LIGHT = {
  bg:'#F0F4FF', surface:'#FFFFFF', card:'#FFFFFF', border:'#E2E8F4',
  accent:'#E8472A', accentSoft:'#E8472A12',
  teal:'#00A88A', tealSoft:'#00A88A12',
  gold:'#D4880A', goldSoft:'#D4880A12',
  text:'#0F172A', textSub:'#334155', muted:'#94A3B8',
  success:'#16A34A', successSoft:'#16A34A12',
  warning:'#D97706', danger:'#DC2626', dangerSoft:'#DC262612',
  info:'#2563EB', infoSoft:'#2563EB12',
  shadow:'rgba(15,23,42,0.08)',
};

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');*,*::before,*::after{box-sizing:border-box}body{margin:0}input,select,button,textarea{font-family:'DM Sans',sans-serif}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:10px}`;

const STATUT_CFG = {
  en_attente:{ label:'En attente', bg:'#F5A62322', color:'#F5A623', dot:'#F5A623' },
  en_cours:  { label:'En cours',   bg:'#4A90D922', color:'#4A90D9', dot:'#4A90D9' },
  livre:     { label:'Livré',      bg:'#2ECC7122', color:'#2ECC71', dot:'#2ECC71' },
  annule:    { label:'Annulé',     bg:'#E74C3C22', color:'#E74C3C', dot:'#E74C3C' },
};

const Badge = ({ statut }) => {
  const c = STATUT_CFG[statut] || { label:statut, bg:'#6B719422', color:'#6B7194', dot:'#6B7194' };
  return (
    <span style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'4px 12px',borderRadius:20,
      background:c.bg,color:c.color,fontSize:11,fontWeight:700,border:`1px solid ${c.dot}33`,whiteSpace:'nowrap' }}>
      <span style={{ width:5,height:5,borderRadius:'50%',background:c.dot }}/>
      {c.label}
    </span>
  );
};

const AV_COLORS = ['#E8472A','#00D4AA','#F5A623','#4A90D9','#9B59B6'];
const Avatar = ({ initials='?', size=36 }) => {
  const c = AV_COLORS[(initials.charCodeAt(0)||0) % AV_COLORS.length];
  return (
    <div style={{ width:size,height:size,borderRadius:'50%',background:`${c}22`,border:`1.5px solid ${c}55`,
      display:'flex',alignItems:'center',justifyContent:'center',fontSize:size*0.33,fontWeight:700,
      color:c,flexShrink:0,fontFamily:"'DM Mono',monospace" }}>
      {initials}
    </div>
  );
};

const ThemeToggle = ({ isDark, toggle, T }) => (
  <button onClick={toggle}
    style={{ display:'flex',alignItems:'center',gap:7,padding:'6px 14px',
      background:isDark ? '#F5A62320' : '#0A0C1415',
      border:`1px solid ${isDark ? '#F5A62355' : '#0A0C1420'}`,
      borderRadius:20,cursor:'pointer',fontSize:12,fontWeight:600,
      color:isDark ? '#F5A623' : T.text,transition:'all 0.2s',
      fontFamily:"'DM Sans',sans-serif" }}>
    <span style={{ fontSize:15 }}>{isDark ? '☀️' : '🌙'}</span>
    {isDark ? 'Mode clair' : 'Mode sombre'}
  </button>
);

const StatCard = ({ label, value, color, icon, T }) => (
  <div style={{ background:T.card,borderRadius:14,border:`1px solid ${T.border}`,
    padding:'18px 20px',position:'relative',overflow:'hidden',
    boxShadow:`0 2px 8px ${T.shadow}`,transition:'background 0.3s,border 0.3s' }}>
    <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0' }}/>
    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10 }}>
      <div style={{ fontSize:10,color:T.muted,fontWeight:600,letterSpacing:'0.07em',textTransform:'uppercase',lineHeight:1.4 }}>{label}</div>
      <div style={{ fontSize:18,width:32,height:32,borderRadius:8,background:`${color}15`,
        display:'flex',alignItems:'center',justifyContent:'center' }}>{icon}</div>
    </div>
    <div style={{ fontSize:28,fontWeight:700,letterSpacing:'-0.04em',fontFamily:"'DM Mono',monospace",color:T.text }}>{value}</div>
  </div>
);

const FInput = ({ label, name, value, onChange, type='text', placeholder='', error='', T }) => (
  <div style={{ marginBottom:14 }}>
    {label && <label style={{ display:'block',fontSize:10,fontWeight:700,color:T.muted,
      marginBottom:6,letterSpacing:'0.07em',textTransform:'uppercase' }}>{label}</label>}
    <input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
      style={{ width:'100%',padding:'10px 14px',background:T.surface,
        border:`1.5px solid ${error ? T.danger : T.border}`,
        borderRadius:9,fontSize:13,color:T.text,outline:'none',boxSizing:'border-box',
        transition:'background 0.3s,border 0.3s' }}/>
    {error && <span style={{ color:T.danger,fontSize:11,marginTop:4,display:'block' }}>⚠ {error}</span>}
  </div>
);

const FSelect = ({ label, name, value, onChange, children, T }) => (
  <div style={{ marginBottom:14 }}>
    {label && <label style={{ display:'block',fontSize:10,fontWeight:700,color:T.muted,
      marginBottom:6,letterSpacing:'0.07em',textTransform:'uppercase' }}>{label}</label>}
    <select name={name} value={value} onChange={onChange}
      style={{ width:'100%',padding:'10px 14px',background:T.surface,border:`1.5px solid ${T.border}`,
        borderRadius:9,fontSize:13,color:T.text,outline:'none',boxSizing:'border-box',
        transition:'background 0.3s,border 0.3s' }}>
      {children}
    </select>
  </div>
);

const Modal = ({ children, onClose, T }) => (
  <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',
    alignItems:'center',justifyContent:'center',zIndex:1000,backdropFilter:'blur(4px)' }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:28,
      width:440,maxWidth:'90vw',boxShadow:`0 20px 60px ${T.shadow}`,transition:'background 0.3s' }}>
      {children}
    </div>
  </div>
);

const EmptyState = ({ icon, text, T }) => (
  <div style={{ textAlign:'center',padding:'50px 20px',background:T.card,borderRadius:14,
    border:`1px solid ${T.border}` }}>
    <div style={{ fontSize:42,marginBottom:10 }}>{icon}</div>
    <p style={{ color:T.muted,fontSize:14,margin:0 }}>{text}</p>
  </div>
);

const CmdRow = ({ label, value, valueColor, T }) => (
  <div style={{ display:'flex',gap:10,fontSize:12,alignItems:'baseline',marginBottom:4 }}>
    <span style={{ color:T.muted,minWidth:80,flexShrink:0 }}>{label}</span>
    <span style={{ color:valueColor || T.text,fontWeight:500 }}>{value}</span>
  </div>
);

function ProfileSection({ accentColor, roleBadge, T }) {
  const [loading, setLoading]         = useState(true);
  const [profile, setProfile]         = useState(null);
  const [activeTab, setActiveTab]     = useState('infos');
  const [success, setSuccess]         = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ first_name:'',last_name:'',email:'',telephone:'',adresse:'',date_de_naissence:'' });
  const [passData, setPassData] = useState({ old_password:'',new_password:'',confirm_password:'' });

  useEffect(() => {
    getProfile().then(res => {
      setProfile(res.data);
      setFormData({ first_name:res.data.first_name||'',last_name:res.data.last_name||'',
        email:res.data.email||'',telephone:res.data.telephone||'',
        adresse:res.data.adresse||'',date_de_naissence:res.data.date_de_naissence||'' });
    }).catch(err => { if (err.response?.status===401) { localStorage.clear(); navigate('/login'); } })
      .finally(() => setLoading(false));
  }, [navigate]);

  const hC = e => { setFormData({...formData,[e.target.name]:e.target.value}); setFieldErrors(p=>({...p,[e.target.name]:''})); };
  const hP = e => { setPassData({...passData,[e.target.name]:e.target.value}); setFieldErrors(p=>({...p,[e.target.name]:''})); };

  const handleSave = async e => {
    e.preventDefault(); setFieldErrors({}); setSuccess('');
    const err = {};
    if (!formData.first_name.trim()) err.first_name = 'Prénom requis.';
    if (!formData.last_name.trim())  err.last_name  = 'Nom requis.';
    if (!formData.email.trim())      err.email      = 'Email requis.';
    if (!formData.adresse.trim())    err.adresse    = 'Adresse requise.';
    if (!/^0[5-7]\d{8}$/.test(formData.telephone.replace(/\s+/g,''))) err.telephone = 'Format invalide : 06XXXXXXXX';
    if (Object.keys(err).length) { setFieldErrors(err); return; }
    try {
      const res = await updateProfile(formData);
      setProfile(res.data); setSuccess('Profil mis à jour !'); setTimeout(() => setSuccess(''), 3000);
    } catch(e) { setFieldErrors(e.response?.data || { first_name:'Erreur serveur.' }); }
  };

  const handlePass = async e => {
    e.preventDefault(); setFieldErrors({}); setSuccess('');
    const err = {};
    if (!passData.old_password) err.old_password = 'Requis.';
    if (!passData.new_password || passData.new_password.length < 8) err.new_password = 'Min. 8 caractères.';
    if (passData.new_password !== passData.confirm_password) err.confirm_password = 'Ne correspond pas.';
    if (Object.keys(err).length) { setFieldErrors(err); return; }
    try {
      await changePassword({ old_password:passData.old_password, new_password:passData.new_password });
      setSuccess('Mot de passe modifié !');
      setPassData({ old_password:'',new_password:'',confirm_password:'' });
      setTimeout(() => setSuccess(''), 3000);
    } catch(e) { setFieldErrors({ old_password:e.response?.data?.error || 'Erreur.' }); }
  };

  if (loading) return <div style={{ textAlign:'center',padding:60,color:T.muted }}>Chargement...</div>;
  const initials = `${profile?.first_name?.charAt(0)||''}${profile?.last_name?.charAt(0)||''}`.toUpperCase();

  return (
    <div>
      <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
        <div>
          <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Mon profil</h1>
          <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>Gérez vos informations personnelles</p>
        </div>
      </div>
      <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,
        padding:'24px 28px',marginBottom:20,display:'flex',alignItems:'center',gap:20,
        boxShadow:`0 2px 8px ${T.shadow}` }}>
        <div style={{ width:64,height:64,borderRadius:'50%',background:`${accentColor}22`,
          border:`2px solid ${accentColor}55`,color:accentColor,fontWeight:800,fontSize:22,
          display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'DM Mono',monospace" }}>
          {initials}
        </div>
        <div>
          <div style={{ fontSize:18,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>
            {profile?.first_name} {profile?.last_name}
          </div>
          <div style={{ fontSize:12,color:T.muted,marginBottom:8 }}>@{profile?.username}</div>
          <span style={{ fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:20,
            background:`${accentColor}22`,color:accentColor,border:`1px solid ${accentColor}44` }}>
            {roleBadge}
          </span>
        </div>
      </div>
      <div style={{ display:'flex',gap:4,marginBottom:20,background:T.surface,borderRadius:12,
        padding:4,border:`1px solid ${T.border}` }}>
        {['infos','password'].map(t => (
          <button key={t} onClick={() => { setActiveTab(t); setSuccess(''); setFieldErrors({}); }}
            style={{ flex:1,padding:'9px 0',borderRadius:9,border:'none',cursor:'pointer',fontSize:13,
              fontWeight:600,fontFamily:"'DM Sans',sans-serif",
              background:activeTab===t ? accentColor : 'transparent',
              color:activeTab===t ? '#fff' : T.muted }}>
            {t==='infos' ? '📋 Mes informations' : '🔒 Mot de passe'}
          </button>
        ))}
      </div>
      {success && (
        <div style={{ background:`${T.success}18`,color:T.success,padding:'11px 16px',
          borderRadius:10,marginBottom:16,fontWeight:600,border:`1px solid ${T.success}33` }}>
          ✅ {success}
        </div>
      )}
      <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:28,
        boxShadow:`0 2px 8px ${T.shadow}` }}>
        {activeTab === 'infos' && (
          <form onSubmit={handleSave} noValidate>
            <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
              <FInput label="Prénom" name="first_name" value={formData.first_name} onChange={hC} error={fieldErrors.first_name} T={T}/>
              <FInput label="Nom"    name="last_name"  value={formData.last_name}  onChange={hC} error={fieldErrors.last_name}  T={T}/>
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
              <FInput label="Téléphone" name="telephone" value={formData.telephone} onChange={hC} placeholder="06XXXXXXXX" error={fieldErrors.telephone} T={T}/>
              <FInput label="Email"     name="email"     value={formData.email}     onChange={hC} type="email" error={fieldErrors.email} T={T}/>
            </div>
            <FInput label="Adresse"           name="adresse"           value={formData.adresse}           onChange={hC} error={fieldErrors.adresse} T={T}/>
            <FInput label="Date de naissance" name="date_de_naissence" value={formData.date_de_naissence} onChange={hC} type="date" T={T}/>
            <button type="submit" style={{ width:'100%',padding:'12px',background:accentColor,color:'#fff',
              border:'none',borderRadius:9,fontWeight:700,fontSize:14,cursor:'pointer',marginTop:4,
              fontFamily:"'DM Sans',sans-serif" }}>💾 Sauvegarder</button>
          </form>
        )}
        {activeTab === 'password' && (
          <form onSubmit={handlePass} noValidate>
            <FInput label="Ancien mot de passe"  name="old_password"     value={passData.old_password}     onChange={hP} type="password" placeholder="Votre ancien mot de passe" error={fieldErrors.old_password}     T={T}/>
            <FInput label="Nouveau mot de passe" name="new_password"     value={passData.new_password}     onChange={hP} type="password" placeholder="Min. 8 caractères"         error={fieldErrors.new_password}     T={T}/>
            <FInput label="Confirmer"            name="confirm_password" value={passData.confirm_password} onChange={hP} type="password" placeholder="Répétez le mot de passe"   error={fieldErrors.confirm_password} T={T}/>
            <button type="submit" style={{ width:'100%',padding:'12px',background:accentColor,color:'#fff',
              border:'none',borderRadius:9,fontWeight:700,fontSize:14,cursor:'pointer',marginTop:4,
              fontFamily:"'DM Sans',sans-serif" }}>🔒 Changer le mot de passe</button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [isDark, setIsDark] = useState(() => {
    const s = localStorage.getItem('delivtrack_theme');
    return s ? s === 'dark' : true;
  });
  const toggleTheme = () => setIsDark(p => {
    localStorage.setItem('delivtrack_theme', p ? 'light' : 'dark');
    return !p;
  });
  const T = isDark ? DARK : LIGHT;

  const [commandes,  setCommandes]  = useState([]);
  const [livreurs,   setLivreurs]   = useState([]);
  const [clients,    setClients]    = useState([]);
  const [vehicules,  setVehicules]  = useState([]);
  const [entrepots,  setEntrepots]  = useState([]);
  const [villes,     setVilles]     = useState([]);
  const [tarifs,     setTarifs]     = useState([]);
  const [activeTab,  setActiveTab]  = useState('dashboard');
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [filtreStatut, setFiltreStatut] = useState('tous');
  const [affectModal,  setAffectModal]  = useState(null);
  const [assignModal,  setAssignModal]  = useState(null);
  const [livreurChoisi, setLivreurChoisi] = useState('');
  const [showVehiculeForm, setShowVehiculeForm] = useState(false);
  const [newVehicule, setNewVehicule] = useState({ marque:'',modele:'',immatriculation:'',capacite:'',type_vehicule:'moto' });
  const [changerVehiculeModal, setChangerVehiculeModal] = useState(null);
  const [vehiculeChoisi, setVehiculeChoisi] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [showEntrepotForm, setShowEntrepotForm] = useState(false);
  const [newEntrepot, setNewEntrepot] = useState({ nom:'',ville:'',adresse:'' });
  const [showVilleForm, setShowVilleForm] = useState(false);
  const [newVille, setNewVille] = useState({ nom:'',code:'' });
  const [showTarifForm, setShowTarifForm] = useState(false);
  const [newTarif, setNewTarif] = useState({ ville_depart:'',ville_arrivee:'',prix_base:'',prix_collecte_domicile:20,prix_livraison_domicile:20 });
  const [time,  setTime]  = useState(new Date());
  const [pulse, setPulse] = useState(false);

  const navigate = useNavigate();
  const prenom   = localStorage.getItem('prenom')   || 'Admin';
  const username = localStorage.getItem('username') || '';

  useEffect(() => {
    const s = document.createElement('style'); s.textContent = FONTS; document.head.appendChild(s);
    const t = setInterval(() => { setTime(new Date()); setPulse(p => !p); }, 1000);
    return () => clearInterval(t);
  }, []);

  const fetchData = async () => {
    setError('');
    try {
      const arr = d => Array.isArray(d) ? d : (d.results || []);
      const [cmdR,livR,cliR,vehR,entR,vilR,tarR] = await Promise.all([
        api.get('/commandes/').catch(() => ({data:[]})),
        api.get('/livreurs/').catch(() => ({data:[]})),
        api.get('/users/').catch(() => ({data:[]})),
        api.get('/vehicules/').catch(() => ({data:[]})),
        api.get('/entrepots/entrepots/').catch(() => ({data:[]})),
        api.get('/entrepots/villes/').catch(() => ({data:[]})),
        api.get('/tarifs/').catch(() => ({data:[]})),
      ]);
      setCommandes(arr(cmdR.data)); setLivreurs(arr(livR.data));
      setClients(arr(cliR.data).filter(u => u.role === 'client'));
      setVehicules(arr(vehR.data)); setEntrepots(arr(entR.data));
      setVilles(arr(vilR.data)); setTarifs(arr(tarR.data));
    } catch(e) {
      if (e.response?.status === 401) { localStorage.clear(); navigate('/login'); }
      else setError('Erreur de chargement des données.');
    } finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  const flash = msg => { setSuccess(msg); setTimeout(() => setSuccess(''), 3000); };

  const handleAffecter = async () => {
    if (!livreurChoisi) return;
    try { await api.patch(`/commandes/${affectModal.id}/affecter/`,{livreur_id:livreurChoisi}); flash(`Commande #${affectModal.id} affectée !`); setAffectModal(null); setLivreurChoisi(''); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleStatut = async (id, statut) => {
    try { await api.patch(`/commandes/${id}/statut/`,{statut}); flash('Statut mis à jour !'); fetchData(); } catch { alert('Erreur statut.'); }
  };
  const handleSupprimerUser = async id => {
    if (!window.confirm('Supprimer ?')) return;
    try { await api.delete(`/users/${id}/`); flash('Supprimé !'); fetchData(); } catch { alert('Erreur.'); }
  };
  const handleSupprimerLivreur = async liv => {
    if (!window.confirm(`Supprimer ${liv.prenom} ${liv.nom} ?`)) return;
    try { await api.delete(`/users/${liv.user}/`); flash('Livreur supprimé !'); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleAddVehicule = async () => {
    if (!newVehicule.marque||!newVehicule.modele||!newVehicule.immatriculation||!newVehicule.capacite) { alert('Remplissez tous les champs !'); return; }
    try { await api.post('/vehicules/',newVehicule); flash('Véhicule ajouté !'); setShowVehiculeForm(false); setNewVehicule({marque:'',modele:'',immatriculation:'',capacite:'',type_vehicule:'moto'}); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleAssignerVehicule = async () => {
    if (!livreurChoisi) return;
    try { await api.patch(`/vehicules/${assignModal.id}/assigner/`,{livreur_id:livreurChoisi}); flash('Assigné !'); setAssignModal(null); setLivreurChoisi(''); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleSupprimerVehicule = async id => {
    if (!window.confirm('Supprimer ?')) return;
    try { await api.delete(`/vehicules/${id}/`); flash('Supprimé !'); fetchData(); } catch { alert('Erreur.'); }
  };
  const handleChangerVehicule = async () => {
    if (!vehiculeChoisi) return;
    try {
      if (changerVehiculeModal.vehicule) { const v=vehicules.find(x=>x.id===changerVehiculeModal.vehicule); if(v) await api.patch(`/vehicules/${v.id}/retirer/`); }
      await api.patch(`/vehicules/${vehiculeChoisi}/assigner/`,{livreur_id:changerVehiculeModal.id});
      flash('Véhicule changé !'); setChangerVehiculeModal(null); setVehiculeChoisi(''); fetchData();
    } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleAddVille = async () => {
    if (!newVille.nom||!newVille.code) { alert('Remplissez tous les champs !'); return; }
    try { await api.post('/entrepots/villes/',newVille); flash('Ville ajoutée !'); setShowVilleForm(false); setNewVille({nom:'',code:''}); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleSupprimerVille = async id => {
    if (!window.confirm('Supprimer ?')) return;
    try { await api.delete(`/entrepots/villes/${id}/`); flash('Ville supprimée !'); fetchData(); } catch { alert('Erreur.'); }
  };
  const handleAddEntrepot = async () => {
    if (!newEntrepot.nom||!newEntrepot.ville||!newEntrepot.adresse) { alert('Remplissez tous les champs !'); return; }
    try { await api.post('/entrepots/entrepots/',newEntrepot); flash('Entrepôt ajouté !'); setShowEntrepotForm(false); setNewEntrepot({nom:'',ville:'',adresse:''}); fetchData(); } catch(e) { alert(e.response?.data?.error||'Erreur.'); }
  };
  const handleSupprimerEntrepot = async id => {
    if (!window.confirm('Supprimer ?')) return;
    try { await api.delete(`/entrepots/entrepots/${id}/`); flash('Entrepôt supprimé !'); fetchData(); } catch { alert('Erreur.'); }
  };
  const handleAddTarif = async () => {
    if (!newTarif.ville_depart||!newTarif.ville_arrivee||!newTarif.prix_base) { alert('Remplissez tous les champs !'); return; }
    if (newTarif.ville_depart===newTarif.ville_arrivee) { alert('Villes différentes !'); return; }
    try { await api.post('/tarifs/',newTarif); flash('Tarif ajouté !'); setShowTarifForm(false); setNewTarif({ville_depart:'',ville_arrivee:'',prix_base:'',prix_collecte_domicile:20,prix_livraison_domicile:20}); fetchData(); } catch(e) { alert(e.response?.data?.error||JSON.stringify(e.response?.data)||'Erreur.'); }
  };
  const handleSupprimerTarif = async id => {
    if (!window.confirm('Supprimer ?')) return;
    try { await api.delete(`/tarifs/${id}/`); flash('Tarif supprimé !'); fetchData(); } catch { alert('Erreur.'); }
  };

  const count = s => commandes.filter(c => c.statut === s).length;
  const nonAffectees = commandes.filter(c => !c.livreur_nom && c.statut === 'en_attente');
  const commFiltrees = filtreStatut === 'tous' ? commandes : commandes.filter(c => c.statut === filtreStatut);

  const NAV = [
    { key:'dashboard', label:'Tableau de bord', icon:'⬡' },
    { key:'commandes', label:'Commandes',        icon:'📦' },
    { key:'livreurs',  label:'Livreurs',          icon:'🛵' },
    { key:'clients',   label:'Clients',            icon:'👥' },
    { key:'vehicules', label:'Véhicules',          icon:'🚗' },
    { key:'entrepots', label:'Entrepôts',          icon:'🏭' },
    { key:'tarifs',    label:'Tarifs',             icon:'💰' },
    { key:'tracking',  label:'Tracking GPS',       icon:'📍' },
    { key:'profile',   label:'Mon profil',         icon:'👤' },
  ];

  const FILTRES = [
    { key:'tous',       label:'Toutes',     color:T.muted   },
    { key:'en_attente', label:'En attente', color:T.warning },
    { key:'en_cours',   label:'En cours',   color:T.info    },
    { key:'livre',      label:'Livrées',    color:T.success },
    { key:'annule',     label:'Annulées',   color:T.danger  },
  ];

  const card         = { background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:'18px 22px',boxShadow:`0 2px 8px ${T.shadow}`,transition:'background 0.3s,border 0.3s' };
  const btnAccent    = { padding:'8px 16px',background:T.accent,color:'#fff',border:'none',borderRadius:8,fontWeight:600,fontSize:12,cursor:'pointer',fontFamily:"'DM Sans',sans-serif" };
  const btnDanger    = { padding:'8px 14px',background:'transparent',border:`1px solid ${T.danger}`,color:T.danger,borderRadius:8,fontWeight:600,fontSize:12,cursor:'pointer' };
  const btnSecondary = { padding:'10px',background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,fontWeight:600,cursor:'pointer',color:T.muted,fontFamily:"'DM Sans',sans-serif" };

  return (
    <div style={{ display:'flex',minHeight:'100vh',background:T.bg,fontFamily:"'DM Sans','Segoe UI',sans-serif",
      color:T.text,transition:'background 0.3s,color 0.3s' }}>

      <aside style={{ width:220,background:T.surface,borderRight:`1px solid ${T.border}`,display:'flex',
        flexDirection:'column',position:'sticky',top:0,height:'100vh',overflowY:'auto',
        transition:'background 0.3s,border 0.3s' }}>
        <div style={{ padding:'24px 20px 20px',borderBottom:`1px solid ${T.border}` }}>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <div style={{ width:34,height:34,borderRadius:10,
              background:`linear-gradient(135deg,${T.accent},${T.gold})`,
              display:'flex',alignItems:'center',justifyContent:'center',fontSize:16 }}>🚚</div>
            <div>
              <div style={{ fontFamily:"'Sora',monospace",fontWeight:700,fontSize:13,color:T.text }}>DelivTrack</div>
              <div style={{ fontSize:9,color:T.muted,letterSpacing:'0.12em' }}>ESPACE ADMIN</div>
            </div>
          </div>
        </div>
        <div style={{ padding:'12px 14px 8px' }}>
          <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:12,
            padding:'12px 14px',display:'flex',alignItems:'center',gap:10 }}>
            <Avatar initials={prenom.charAt(0).toUpperCase()} size={36}/>
            <div>
              <div style={{ fontSize:12,fontWeight:600,color:T.text }}>{prenom}</div>
              <div style={{ fontSize:10,color:T.muted }}>@{username}</div>
              <div style={{ background:`${T.accent}22`,color:T.accent,fontSize:9,fontWeight:700,
                padding:'2px 8px',borderRadius:20,marginTop:4,display:'inline-block',
                border:`1px solid ${T.accent}33` }}>Administrateur</div>
            </div>
          </div>
        </div>
        <nav style={{ padding:'4px 10px',flex:1 }}>
          {NAV.map(item => (
            <button key={item.key} onClick={() => setActiveTab(item.key)}
              style={{ display:'flex',alignItems:'center',gap:9,width:'100%',padding:'9px 12px',
                borderRadius:8,border:'none',cursor:'pointer',fontSize:12,
                fontWeight:activeTab===item.key ? 600 : 400,
                background:activeTab===item.key ? T.accentSoft : 'transparent',
                color:activeTab===item.key ? T.accent : T.muted,
                borderLeft:activeTab===item.key ? `3px solid ${T.accent}` : '3px solid transparent',
                marginBottom:2,textAlign:'left',transition:'all 0.15s',fontFamily:"'DM Sans',sans-serif" }}>
              <span>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <button onClick={() => { localStorage.clear(); navigate('/login'); }}
          style={{ display:'flex',alignItems:'center',gap:9,padding:'12px 22px',border:'none',
            background:'transparent',color:T.danger,fontSize:12,fontWeight:500,cursor:'pointer',
            borderTop:`1px solid ${T.border}`,fontFamily:"'DM Sans',sans-serif" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Déconnexion
        </button>
      </aside>

      <main style={{ flex:1,overflowY:'auto' }}>
        <header style={{ padding:'14px 28px',borderBottom:`1px solid ${T.border}`,background:T.surface,
          position:'sticky',top:0,zIndex:10,display:'flex',alignItems:'center',justifyContent:'space-between',
          transition:'background 0.3s,border 0.3s' }}>
          <div>
            <h1 style={{ margin:0,fontSize:18,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>
              {NAV.find(n => n.key === activeTab)?.label || 'Dashboard'}
            </h1>
            <div style={{ fontSize:11,color:T.muted,marginTop:2,textTransform:'capitalize' }}>
              {new Date().toLocaleDateString('fr-MA',{weekday:'long',day:'numeric',month:'long'})}
            </div>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <ThemeToggle isDark={isDark} toggle={toggleTheme} T={T}/>
            <div style={{ fontFamily:"'DM Mono',monospace",fontSize:11,color:T.teal,background:T.tealSoft,
              padding:'5px 12px',borderRadius:20,border:`1px solid ${T.teal}33`,display:'flex',alignItems:'center',gap:7 }}>
              <span style={{ width:6,height:6,borderRadius:'50%',background:T.teal,
                boxShadow:`0 0 5px ${T.teal}`,opacity:pulse?1:0.3,transition:'opacity 0.5s',display:'inline-block' }}/>
              {time.toLocaleTimeString('fr-MA',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
            </div>
            
          </div>
        </header>

        <div style={{ padding:'24px 28px' }}>
          {success && <div style={{ background:`${T.success}18`,color:T.success,padding:'11px 16px',borderRadius:10,marginBottom:20,fontWeight:600,border:`1px solid ${T.success}33` }}>✅ {success}</div>}
          {error   && <div style={{ background:`${T.danger}18`, color:T.danger, padding:'11px 16px',borderRadius:10,marginBottom:20,fontWeight:600,border:`1px solid ${T.danger}33` }}>⚠ {error}</div>}

          {activeTab === 'profile' && <ProfileSection accentColor={T.accent} roleBadge="🛡️ Administrateur" T={T}/>}

          {activeTab === 'dashboard' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24 }}>
                <div>
                  <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Bonjour, {prenom} 👋</h1>
                  <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>Vue d'ensemble de la plateforme</p>
                </div>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:14 }}>
                <StatCard label="Commandes"  value={commandes.length}    color={T.teal}    icon="📦" T={T}/>
                <StatCard label="En attente" value={count('en_attente')} color={T.warning} icon="⏳" T={T}/>
                <StatCard label="En cours"   value={count('en_cours')}   color={T.info}    icon="🚚" T={T}/>
                <StatCard label="Livrées"    value={count('livre')}      color={T.success} icon="✓"  T={T}/>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14,marginBottom:24 }}>
                <StatCard label="Livreurs"  value={livreurs.length}  color={T.accent} icon="🛵" T={T}/>
                <StatCard label="Clients"   value={clients.length}   color={T.gold}   icon="👥" T={T}/>
                <StatCard label="Entrepôts" value={entrepots.length} color="#9B59B6"  icon="🏭" T={T}/>
              </div>
              <div style={card}>
                <h2 style={{ margin:'0 0 16px',fontSize:14,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Commandes à affecter</h2>
                {nonAffectees.length === 0
                  ? <p style={{ color:T.muted,fontSize:13,margin:0 }}>Toutes les commandes sont affectées. ✓</p>
                  : nonAffectees.slice(0,5).map(cmd => (
                    <div key={cmd.id} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 0',borderBottom:`1px solid ${T.border}` }}>
                      <div style={{ display:'flex',gap:12,alignItems:'center' }}>
                        <span style={{ fontFamily:"'DM Mono',monospace",fontSize:12,color:T.accent,fontWeight:600 }}>#{cmd.id}</span>
                        <span style={{ fontSize:13,color:T.text }}>{cmd.client_nom}</span>
                        {cmd.entrepot_depart_detail && <span style={{ fontSize:12,color:T.muted }}>{cmd.entrepot_depart_detail.ville} → {cmd.entrepot_arrivee_detail?.ville}</span>}
                      </div>
                      <button style={btnAccent} onClick={() => { setAffectModal(cmd); setLivreurChoisi(''); }}>Affecter un livreur</button>
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {activeTab === 'commandes' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div>
                  <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Toutes les commandes</h1>
                  <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{commandes.length} commande(s)</p>
                </div>
              </div>
              <div style={{ display:'flex',gap:8,marginBottom:20,flexWrap:'wrap' }}>
                {FILTRES.map(f => (
                  <button key={f.key} onClick={() => setFiltreStatut(f.key)}
                    style={{ padding:'7px 14px',borderRadius:8,cursor:'pointer',fontSize:12,fontWeight:600,
                      background:filtreStatut===f.key ? `${f.color}22` : T.card,
                      color:filtreStatut===f.key ? f.color : T.muted,
                      border:filtreStatut===f.key ? `1px solid ${f.color}55` : `1px solid ${T.border}`,
                      display:'flex',alignItems:'center',gap:6,fontFamily:"'DM Sans',sans-serif" }}>
                    {f.label}
                    <span style={{ background:filtreStatut===f.key?`${f.color}33`:T.border,borderRadius:20,padding:'1px 7px',fontSize:10,fontWeight:700 }}>
                      {f.key==='tous' ? commandes.length : count(f.key)}
                    </span>
                  </button>
                ))}
              </div>
              {loading ? <div style={{ textAlign:'center',padding:40,color:T.muted }}>Chargement...</div>
              : commFiltrees.length === 0 ? <EmptyState icon="📦" text="Aucune commande trouvée" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
                  {commFiltrees.map(cmd => (
                    <div key={cmd.id} style={card}>
                      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14 }}>
                        <span style={{ fontFamily:"'DM Mono',monospace",fontSize:13,color:T.accent,fontWeight:700 }}>Commande #{cmd.id}</span>
                        <Badge statut={cmd.statut}/>
                      </div>
                      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4px 24px',marginBottom:14 }}>
                        <CmdRow label="Client"  value={cmd.client_nom} T={T}/>
                        <CmdRow label="Livreur" value={cmd.livreur_nom||'Non affecté'} valueColor={cmd.livreur_nom?T.success:T.danger} T={T}/>
                        <CmdRow label="Colis"   value={cmd.description} T={T}/>
                        <CmdRow label="Prix"    value={`${cmd.prix_total} MAD`} valueColor={T.gold} T={T}/>
                        {cmd.entrepot_depart_detail && <CmdRow label="Trajet" value={`${cmd.entrepot_depart_detail.nom} → ${cmd.entrepot_arrivee_detail?.nom}`} T={T}/>}
                        <CmdRow label="Date" value={new Date(cmd.date_creation).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})} T={T}/>
                        {cmd.collecte_domicile  && <CmdRow label="Collecte"  value={`🚚 ${cmd.adresse_collecte}`}  valueColor={T.info} T={T}/>}
                        {cmd.livraison_domicile && <CmdRow label="Livraison" value={`🏠 ${cmd.adresse_livraison}`} valueColor={T.info} T={T}/>}
                      </div>
                      <div style={{ paddingTop:12,borderTop:`1px solid ${T.border}`,display:'flex',gap:8 }}>
                        {cmd.statut==='en_attente' && <button style={btnAccent} onClick={() => { setAffectModal(cmd); setLivreurChoisi(''); }}>{cmd.livreur_nom?'Changer livreur':'Affecter livreur'}</button>}
                        {cmd.statut!=='annule'&&cmd.statut!=='livre' && <button style={btnDanger} onClick={() => handleStatut(cmd.id,'annule')}>Annuler</button>}
                      </div>
                    </div>
                  ))}
                </div>
              }
            </div>
          )}

          {activeTab === 'livreurs' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Livreurs</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{livreurs.length} livreur(s)</p></div>
              </div>
              {livreurs.length === 0 ? <EmptyState icon="🛵" text="Aucun livreur" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                {livreurs.map(liv => (
                  <div key={liv.id} style={{ ...card,display:'flex',alignItems:'center',gap:14 }}>
                    <Avatar initials={`${liv.prenom?.charAt(0)||''}${liv.nom?.charAt(0)||''}`} size={44}/>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:14,color:T.text }}>{liv.prenom} {liv.nom}</div>
                      <div style={{ fontSize:12,color:T.muted,marginTop:2 }}>📱 {liv.telephone}</div>
                      {liv.vehicule_detail
                        ? <div style={{ fontSize:12,color:T.muted }}>🚗 {liv.vehicule_detail.marque} {liv.vehicule_detail.modele} — {liv.vehicule_detail.immatriculation}</div>
                        : <div style={{ fontSize:12,color:T.danger }}>Aucun véhicule assigné</div>}
                    </div>
                    <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                      <span style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'4px 10px',borderRadius:20,fontSize:10,fontWeight:700,
                        background:liv.disponibilite?T.successSoft:T.dangerSoft,
                        color:liv.disponibilite?T.success:T.danger,
                        border:`1px solid ${liv.disponibilite?T.success:T.danger}33` }}>
                        <span style={{ width:5,height:5,borderRadius:'50%',background:liv.disponibilite?T.success:T.danger }}/>
                        {liv.disponibilite?'Disponible':'Indisponible'}
                      </span>
                      <button style={btnAccent} onClick={() => { setChangerVehiculeModal(liv); setVehiculeChoisi(''); }}>Changer véhicule</button>
                      <button style={btnDanger} onClick={() => handleSupprimerLivreur(liv)}>Supprimer</button>
                    </div>
                  </div>
                ))}
              </div>}
            </div>
          )}

          {activeTab === 'clients' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Clients</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{clients.length} client(s)</p></div>
              </div>
              {clients.length === 0 ? <EmptyState icon="👥" text="Aucun client" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                {clients.map(cli => (
                  <div key={cli.id} style={{ ...card,display:'flex',alignItems:'center',gap:14 }}>
                    <Avatar initials={`${cli.first_name?.charAt(0)||''}${cli.last_name?.charAt(0)||''}`} size={44}/>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:14,color:T.text }}>{cli.first_name} {cli.last_name}</div>
                      <div style={{ fontSize:12,color:T.muted }}>@{cli.username} · {cli.email}</div>
                      {cli.telephone && <div style={{ fontSize:12,color:T.muted }}>📱 {cli.telephone}</div>}
                    </div>
                    <button style={btnDanger} onClick={() => handleSupprimerUser(cli.id)}>Supprimer</button>
                  </div>
                ))}
              </div>}
            </div>
          )}

          {activeTab === 'vehicules' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Véhicules</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{vehicules.length} véhicule(s)</p></div>
                <button style={btnAccent} onClick={() => setShowVehiculeForm(p=>!p)}>{showVehiculeForm?'✕ Annuler':'+ Ajouter'}</button>
              </div>
              {showVehiculeForm && (
                <div style={{ ...card,marginBottom:20 }}>
                  <h3 style={{ margin:'0 0 16px',fontSize:14,fontWeight:700,color:T.text }}>Nouveau véhicule</h3>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                    <FInput label="Marque"          value={newVehicule.marque}          onChange={e=>setNewVehicule(p=>({...p,marque:e.target.value}))}          T={T}/>
                    <FInput label="Modèle"          value={newVehicule.modele}          onChange={e=>setNewVehicule(p=>({...p,modele:e.target.value}))}          T={T}/>
                    <FInput label="Immatriculation" value={newVehicule.immatriculation} onChange={e=>setNewVehicule(p=>({...p,immatriculation:e.target.value}))} T={T}/>
                    <FInput label="Capacité (kg)"   value={newVehicule.capacite}        onChange={e=>setNewVehicule(p=>({...p,capacite:e.target.value}))}        type="number" T={T}/>
                  </div>
                  <FSelect label="Type" value={newVehicule.type_vehicule} onChange={e=>setNewVehicule(p=>({...p,type_vehicule:e.target.value}))} T={T}>
                    <option value="moto">Moto</option><option value="voiture">Voiture</option>
                    <option value="camion">Camion</option><option value="velo">Vélo</option>
                  </FSelect>
                  <button style={btnAccent} onClick={handleAddVehicule}>Enregistrer</button>
                </div>
              )}
              {vehicules.length === 0 ? <EmptyState icon="🚗" text="Aucun véhicule" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                {vehicules.map(v => (
                  <div key={v.id} style={{ ...card,display:'flex',alignItems:'center',gap:14 }}>
                    <div style={{ width:44,height:44,borderRadius:12,background:`${T.gold}15`,
                      border:`1px solid ${T.gold}33`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20 }}>🚗</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:14,color:T.text }}>{v.marque} {v.modele}</div>
                      <div style={{ fontSize:12,color:T.muted }}>🔑 {v.immatriculation} · 📦 {v.capacite} kg · {v.type_display}</div>
                    </div>
                    <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                      <span style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'4px 10px',borderRadius:20,fontSize:10,fontWeight:700,
                        background:v.disponible?T.successSoft:T.dangerSoft,color:v.disponible?T.success:T.danger,
                        border:`1px solid ${v.disponible?T.success:T.danger}33` }}>
                        <span style={{ width:5,height:5,borderRadius:'50%',background:v.disponible?T.success:T.danger }}/>
                        {v.disponible?'Disponible':'Assigné'}
                      </span>
                      {v.disponible && <button style={btnAccent} onClick={() => { setAssignModal(v); setLivreurChoisi(''); }}>Assigner</button>}
                      <button style={btnDanger} onClick={() => handleSupprimerVehicule(v.id)}>Supprimer</button>
                    </div>
                  </div>
                ))}
              </div>}
            </div>
          )}

          {activeTab === 'entrepots' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Entrepôts & Villes</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{entrepots.length} entrepôt(s) — {villes.length} ville(s)</p></div>
                <div style={{ display:'flex',gap:8 }}>
                  <button style={btnAccent} onClick={() => { setShowVilleForm(p=>!p); setShowEntrepotForm(false); }}>{showVilleForm?'✕':'+ Ville'}</button>
                  <button style={{ ...btnAccent,background:T.teal }} onClick={() => { setShowEntrepotForm(p=>!p); setShowVilleForm(false); }}>{showEntrepotForm?'✕':'+ Entrepôt'}</button>
                </div>
              </div>
              {showVilleForm && (
                <div style={{ ...card,marginBottom:20 }}>
                  <h3 style={{ margin:'0 0 14px',fontSize:14,fontWeight:700,color:T.text }}>Nouvelle ville</h3>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                    <FInput label="Nom"  value={newVille.nom}  onChange={e=>setNewVille(p=>({...p,nom:e.target.value}))}  T={T}/>
                    <FInput label="Code" value={newVille.code} onChange={e=>setNewVille(p=>({...p,code:e.target.value}))} T={T}/>
                  </div>
                  <button style={btnAccent} onClick={handleAddVille}>Ajouter</button>
                </div>
              )}
              {showEntrepotForm && (
                <div style={{ ...card,marginBottom:20 }}>
                  <h3 style={{ margin:'0 0 14px',fontSize:14,fontWeight:700,color:T.text }}>Nouvel entrepôt</h3>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                    <FInput label="Nom" value={newEntrepot.nom} onChange={e=>setNewEntrepot(p=>({...p,nom:e.target.value}))} T={T}/>
                    <FSelect label="Ville" value={newEntrepot.ville} onChange={e=>setNewEntrepot(p=>({...p,ville:e.target.value}))} T={T}>
                      <option value="">-- Choisir --</option>
                      {villes.map(v=><option key={v.id} value={v.id}>{v.nom}</option>)}
                    </FSelect>
                  </div>
                  <FInput label="Adresse" value={newEntrepot.adresse} onChange={e=>setNewEntrepot(p=>({...p,adresse:e.target.value}))} T={T}/>
                  <button style={{ ...btnAccent,background:T.teal }} onClick={handleAddEntrepot}>Ajouter</button>
                </div>
              )}
              <h3 style={{ fontSize:13,fontWeight:700,color:T.text,marginBottom:12 }}>Villes ({villes.length})</h3>
              <div style={{ display:'flex',flexWrap:'wrap',gap:8,marginBottom:24 }}>
                {villes.length === 0 ? <p style={{ color:T.muted,fontSize:13 }}>Aucune ville.</p>
                : villes.map(v => (
                  <div key={v.id} style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:10,padding:'8px 14px',display:'flex',alignItems:'center',gap:10 }}>
                    <span style={{ fontSize:13,fontWeight:600,color:T.text }}>📍 {v.nom}</span>
                    <span style={{ background:`${T.accent}22`,color:T.accent,borderRadius:6,padding:'2px 8px',fontSize:11,fontWeight:700 }}>{v.code}</span>
                    <button onClick={() => handleSupprimerVille(v.id)} style={{ background:'transparent',border:'none',color:T.danger,cursor:'pointer',fontSize:14,padding:'0 4px' }}>✕</button>
                  </div>
                ))}
              </div>
              <h3 style={{ fontSize:13,fontWeight:700,color:T.text,marginBottom:12 }}>Entrepôts ({entrepots.length})</h3>
              {entrepots.length === 0 ? <EmptyState icon="🏭" text="Aucun entrepôt" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                {entrepots.map(e => (
                  <div key={e.id} style={{ ...card,display:'flex',alignItems:'center',gap:14 }}>
                    <div style={{ width:44,height:44,borderRadius:12,background:`${T.warning}15`,border:`1px solid ${T.warning}33`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20 }}>🏭</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:14,color:T.text }}>{e.nom}</div>
                      <div style={{ fontSize:12,color:T.muted }}>📍 {e.ville_nom} · 🏠 {e.adresse}</div>
                    </div>
                    <button style={btnDanger} onClick={() => handleSupprimerEntrepot(e.id)}>Supprimer</button>
                  </div>
                ))}
              </div>}
            </div>
          )}

          {activeTab === 'tarifs' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Tarifs entre villes</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{tarifs.length} tarif(s)</p></div>
                <button style={btnAccent} onClick={() => setShowTarifForm(p=>!p)}>{showTarifForm?'✕ Annuler':'+ Nouveau tarif'}</button>
              </div>
              {showTarifForm && (
                <div style={{ ...card,marginBottom:20 }}>
                  <h3 style={{ margin:'0 0 14px',fontSize:14,fontWeight:700,color:T.text }}>Nouveau tarif</h3>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                    <FSelect label="Ville de départ"  value={newTarif.ville_depart}  onChange={e=>setNewTarif(p=>({...p,ville_depart:e.target.value}))}  T={T}><option value="">-- Choisir --</option>{villes.map(v=><option key={v.id} value={v.id}>{v.nom}</option>)}</FSelect>
                    <FSelect label="Ville d'arrivée" value={newTarif.ville_arrivee} onChange={e=>setNewTarif(p=>({...p,ville_arrivee:e.target.value}))} T={T}><option value="">-- Choisir --</option>{villes.filter(v=>v.id!==parseInt(newTarif.ville_depart)).map(v=><option key={v.id} value={v.id}>{v.nom}</option>)}</FSelect>
                    <FInput label="Prix de base (MAD)"       type="number" value={newTarif.prix_base}               onChange={e=>setNewTarif(p=>({...p,prix_base:e.target.value}))}               T={T}/>
                    <FInput label="Collecte domicile (MAD)"  type="number" value={newTarif.prix_collecte_domicile}  onChange={e=>setNewTarif(p=>({...p,prix_collecte_domicile:e.target.value}))}  T={T}/>
                    <FInput label="Livraison domicile (MAD)" type="number" value={newTarif.prix_livraison_domicile} onChange={e=>setNewTarif(p=>({...p,prix_livraison_domicile:e.target.value}))} T={T}/>
                  </div>
                  <button style={btnAccent} onClick={handleAddTarif}>Enregistrer</button>
                </div>
              )}
              {tarifs.length === 0 ? <EmptyState icon="💰" text="Aucun tarif configuré" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
                {tarifs.map(t => (
                  <div key={t.id} style={card}>
                    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14 }}>
                      <span style={{ fontSize:15,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>{t.ville_depart_nom} → {t.ville_arrivee_nom}</span>
                      <span style={{ background:`${T.success}22`,color:T.success,padding:'4px 12px',borderRadius:20,fontSize:12,fontWeight:700,border:`1px solid ${T.success}33` }}>{t.prix_base} MAD</span>
                    </div>
                    <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:14 }}>
                      {[['Prix de base',`${t.prix_base} MAD`],['+ Collecte dom.',`+${t.prix_collecte_domicile} MAD`],['Max possible',`${parseFloat(t.prix_base)+parseFloat(t.prix_collecte_domicile)+parseFloat(t.prix_livraison_domicile)} MAD`]].map(([l,v])=>(
                        <div key={l} style={{ background:T.surface,borderRadius:10,padding:'10px 14px',border:`1px solid ${T.border}` }}>
                          <div style={{ fontSize:10,color:T.muted,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',marginBottom:4 }}>{l}</div>
                          <div style={{ fontSize:13,fontWeight:700,color:T.text,fontFamily:"'DM Mono',monospace" }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ paddingTop:12,borderTop:`1px solid ${T.border}` }}>
                      <button style={btnDanger} onClick={() => handleSupprimerTarif(t.id)}>Supprimer</button>
                    </div>
                  </div>
                ))}
              </div>}
            </div>
          )}

          {activeTab === 'tracking' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:24 }}>
                <div><h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Tracking GPS</h1><p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>Positions des livreurs en temps réel</p></div>
              </div>
              <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:14,overflow:'hidden' }}>
                <TrackingMap role="admin"/>
              </div>
            </div>
          )}
        </div>
      </main>

      <button onClick={() => setChatOpen(p=>!p)} style={{ position:'fixed',bottom:24,right:24,
        background:T.accent,color:'#fff',border:'none',borderRadius:'50%',width:52,height:52,
        fontSize:20,cursor:'pointer',boxShadow:`0 4px 16px ${T.accent}55`,zIndex:1999,
        display:'flex',alignItems:'center',justifyContent:'center' }}>💬</button>
     <Chat isOpen={chatOpen} onClose={() => setChatOpen(false)} isDark={isDark}/>

      {affectModal && (
        <Modal onClose={() => { setAffectModal(null); setLivreurChoisi(''); }} T={T}>
          <h3 style={{ margin:'0 0 8px',fontSize:16,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Affecter un livreur</h3>
          <p style={{ color:T.muted,fontSize:13,marginBottom:16 }}>Commande <span style={{ color:T.accent }}>#{affectModal.id}</span> — {affectModal.client_nom}</p>
          {affectModal.entrepot_depart_detail && <p style={{ color:T.teal,fontSize:12,marginBottom:16 }}>🏭 {affectModal.entrepot_depart_detail.ville} → {affectModal.entrepot_arrivee_detail?.ville}</p>}
          <FSelect value={livreurChoisi} onChange={e=>setLivreurChoisi(e.target.value)} T={T}>
            <option value="">-- Choisir un livreur --</option>
            {livreurs.map(l=><option key={l.id} value={l.id}>{l.prenom} {l.nom}{l.vehicule_detail?` — ${l.vehicule_detail.marque} ${l.vehicule_detail.modele}`:' (sans véhicule)'}</option>)}
          </FSelect>
          <div style={{ display:'flex',gap:10 }}>
            <button style={{ ...btnSecondary,flex:1 }} onClick={() => { setAffectModal(null); setLivreurChoisi(''); }}>Annuler</button>
            <button style={{ ...btnAccent,flex:1,justifyContent:'center',opacity:livreurChoisi?1:0.5 }} onClick={handleAffecter} disabled={!livreurChoisi}>Confirmer</button>
          </div>
        </Modal>
      )}

      {assignModal && (
        <Modal onClose={() => { setAssignModal(null); setLivreurChoisi(''); }} T={T}>
          <h3 style={{ margin:'0 0 8px',fontSize:16,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Assigner à un livreur</h3>
          <p style={{ color:T.muted,fontSize:13,marginBottom:16 }}>Véhicule : <span style={{ color:T.gold }}>{assignModal.marque} {assignModal.modele}</span></p>
          <FSelect value={livreurChoisi} onChange={e=>setLivreurChoisi(e.target.value)} T={T}>
            <option value="">-- Choisir un livreur --</option>
            {livreurs.filter(l=>!l.vehicule).map(l=><option key={l.id} value={l.id}>{l.prenom} {l.nom}</option>)}
          </FSelect>
          <div style={{ display:'flex',gap:10 }}>
            <button style={{ ...btnSecondary,flex:1 }} onClick={() => { setAssignModal(null); setLivreurChoisi(''); }}>Annuler</button>
            <button style={{ ...btnAccent,flex:1,opacity:livreurChoisi?1:0.5 }} onClick={handleAssignerVehicule} disabled={!livreurChoisi}>Confirmer</button>
          </div>
        </Modal>
      )}

      {changerVehiculeModal && (
        <Modal onClose={() => { setChangerVehiculeModal(null); setVehiculeChoisi(''); }} T={T}>
          <h3 style={{ margin:'0 0 8px',fontSize:16,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Changer le véhicule</h3>
          <p style={{ color:T.muted,fontSize:13,marginBottom:4 }}>Livreur : <span style={{ color:T.teal }}>{changerVehiculeModal.prenom} {changerVehiculeModal.nom}</span></p>
          <p style={{ color:T.muted,fontSize:12,marginBottom:16 }}>Actuel : {changerVehiculeModal.vehicule_detail?`${changerVehiculeModal.vehicule_detail.marque} ${changerVehiculeModal.vehicule_detail.modele}`:'Aucun'}</p>
          <FSelect value={vehiculeChoisi} onChange={e=>setVehiculeChoisi(e.target.value)} T={T}>
            <option value="">-- Choisir un véhicule disponible --</option>
            {vehicules.filter(v=>v.disponible).map(v=><option key={v.id} value={v.id}>{v.marque} {v.modele} — {v.immatriculation}</option>)}
          </FSelect>
          <div style={{ display:'flex',gap:10 }}>
            <button style={{ ...btnSecondary,flex:1 }} onClick={() => { setChangerVehiculeModal(null); setVehiculeChoisi(''); }}>Annuler</button>
            <button style={{ ...btnAccent,flex:1,opacity:vehiculeChoisi?1:0.5 }} onClick={handleChangerVehicule} disabled={!vehiculeChoisi}>Confirmer</button>
          </div>
        </Modal>
      )}
    </div>
  );
}