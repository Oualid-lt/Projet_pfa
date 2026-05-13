import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getProfile, updateProfile, changePassword } from '../services/api';
import Chat from '../components/chat';
import TrackingMap from '../components/TrackingMap';

// ── Design Tokens ──────────────────────────────────────────────────────────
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

const STATUT_CONFIG = {
  en_attente:{ label:'En attente', bg:'#F5A62322', color:'#F5A623', dot:'#F5A623' },
  en_cours:  { label:'En cours',   bg:'#4A90D922', color:'#4A90D9', dot:'#4A90D9' },
  livre:     { label:'Livré',      bg:'#2ECC7122', color:'#2ECC71', dot:'#2ECC71' },
  annule:    { label:'Annulé',     bg:'#E74C3C22', color:'#E74C3C', dot:'#E74C3C' },
};
const PAIEMENT_STATUT = {
  en_attente:{ label:'En attente', color:'#F5A623', bg:'#F5A62322' },
  paye:      { label:'Payé',       color:'#2ECC71', bg:'#2ECC7122' },
  echoue:    { label:'Échoué',     color:'#E74C3C', bg:'#E74C3C22' },
  rembourse: { label:'Remboursé',  color:'#4A90D9', bg:'#4A90D922' },
};

const POIDS_MAX_MOTO    = 30;
const POIDS_MAX_VOITURE = 300;

function getPoidsInfo(poids) {
  const p = parseFloat(poids);
  if (!poids || p <= 0) return null;
  if (p <= POIDS_MAX_MOTO)    return { icon:'🛵', label:'Moto',    color:'#10B981', detail:`Poids ≤ ${POIDS_MAX_MOTO} kg`, valide:true };
  if (p <= POIDS_MAX_VOITURE) return { icon:'🚗', label:'Voiture', color:'#F59E0B', detail:`Poids entre ${POIDS_MAX_MOTO+0.1} et ${POIDS_MAX_VOITURE} kg`, valide:true };
  return {
    icon:'❌', label:'Poids non supporté', color:'#E74C3C', valide:false,
    detail:`Le poids maximum pour la collecte/livraison à domicile est ${POIDS_MAX_VOITURE} kg. Pour les colis plus lourds, déposez directement en entrepôt.`,
  };
}

// ── Theme Toggle ───────────────────────────────────────────────────────────
const ThemeToggle = ({ isDark, toggle, T }) => (
  <button onClick={toggle}
    title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
    style={{ display:'flex',alignItems:'center',gap:7,padding:'6px 14px',
      background:isDark ? '#F5A62320' : '#0A0C1415',
      border:`1px solid ${isDark ? '#F5A62355' : '#0A0C1420'}`,
      borderRadius:20,cursor:'pointer',fontSize:12,fontWeight:600,
      color:isDark ? '#F5A623' : T.text,transition:'all 0.2s',fontFamily:"'DM Sans',sans-serif" }}>
    <span style={{ fontSize:15 }}>{isDark ? '☀️' : '🌙'}</span>
    {isDark ? 'Mode clair' : 'Mode sombre'}
  </button>
);

const Badge = ({ statut }) => {
  const cfg = STATUT_CONFIG[statut] || { label:statut, bg:'#6B719422', color:'#6B7194', dot:'#6B7194' };
  return (
    <span style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'4px 12px',borderRadius:20,
      background:cfg.bg,color:cfg.color,fontSize:11,fontWeight:700,border:`1px solid ${cfg.dot}33`,whiteSpace:'nowrap' }}>
      <span style={{ width:5,height:5,borderRadius:'50%',background:cfg.dot,display:'inline-block' }}/>
      {cfg.label}
    </span>
  );
};

const AV_COLORS = ['#E8472A','#00D4AA','#F5A623','#4A90D9','#9B59B6'];
const Avatar = ({ initials='?', size=34 }) => {
  const c = AV_COLORS[(initials.charCodeAt(0)||0) % AV_COLORS.length];
  return (
    <div style={{ width:size,height:size,borderRadius:'50%',background:`${c}22`,border:`1.5px solid ${c}55`,
      display:'flex',alignItems:'center',justifyContent:'center',fontSize:size*0.32,fontWeight:700,color:c,
      flexShrink:0,fontFamily:"'DM Mono',monospace" }}>{initials}</div>
  );
};

const StatCard = ({ label, value, color, icon, T }) => (
  <div style={{ background:T.card,borderRadius:14,border:`1px solid ${T.border}`,padding:'18px 20px',
    position:'relative',overflow:'hidden',boxShadow:`0 2px 8px ${T.shadow}`,transition:'background 0.3s,border 0.3s' }}>
    <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0' }}/>
    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10 }}>
      <div style={{ fontSize:10,color:T.muted,fontWeight:600,letterSpacing:'0.07em',textTransform:'uppercase',lineHeight:1.4 }}>{label}</div>
      <div style={{ fontSize:18,width:32,height:32,borderRadius:8,background:`${color}15`,display:'flex',alignItems:'center',justifyContent:'center' }}>{icon}</div>
    </div>
    <div style={{ fontSize:28,fontWeight:700,letterSpacing:'-0.04em',fontFamily:"'DM Mono',monospace",color:T.text }}>{value}</div>
  </div>
);

const FInput = ({ label, name, value, onChange, type='text', placeholder='', error='', min, max, step, T }) => (
  <div style={{ marginBottom:14 }}>
    {label && <label style={{ display:'block',fontSize:10,fontWeight:700,color:T.muted,marginBottom:6,letterSpacing:'0.07em',textTransform:'uppercase' }}>{label}</label>}
    <input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} min={min} max={max} step={step}
      style={{ width:'100%',padding:'10px 14px',background:T.surface,border:`1.5px solid ${error?T.danger:T.border}`,
        borderRadius:9,fontSize:13,color:T.text,outline:'none',boxSizing:'border-box',transition:'background 0.3s,border 0.3s' }}/>
    {error && <span style={{ color:T.danger,fontSize:11,marginTop:4,display:'block' }}>⚠ {error}</span>}
  </div>
);

const FSelect = ({ label, name, value, onChange, children, T }) => (
  <div style={{ marginBottom:14 }}>
    {label && <label style={{ display:'block',fontSize:10,fontWeight:700,color:T.muted,marginBottom:6,letterSpacing:'0.07em',textTransform:'uppercase' }}>{label}</label>}
    <select name={name} value={value} onChange={onChange}
      style={{ width:'100%',padding:'10px 14px',background:T.surface,border:`1.5px solid ${T.border}`,
        borderRadius:9,fontSize:13,color:T.text,outline:'none',boxSizing:'border-box',transition:'background 0.3s,border 0.3s' }}>
      {children}
    </select>
  </div>
);

const Modal = ({ children, onClose, T }) => (
  <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',alignItems:'center',
    justifyContent:'center',zIndex:1000,backdropFilter:'blur(4px)' }}
    onClick={e => e.target===e.currentTarget && onClose()}>
    <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:28,
      width:440,maxWidth:'90vw',boxShadow:`0 20px 60px ${T.shadow}`,transition:'background 0.3s' }}>
      {children}
    </div>
  </div>
);

const EmptyState = ({ icon, text, T }) => (
  <div style={{ textAlign:'center',padding:'50px 20px',background:T.card,borderRadius:14,border:`1px solid ${T.border}` }}>
    <div style={{ fontSize:42,marginBottom:10 }}>{icon}</div>
    <p style={{ color:T.muted,fontSize:14,margin:0 }}>{text}</p>
  </div>
);

const CmdRow = ({ label, value, valueColor, T }) => (
  <div style={{ display:'flex',gap:10,fontSize:12,alignItems:'baseline',marginBottom:4 }}>
    <span style={{ color:T.muted,minWidth:80,flexShrink:0 }}>{label}</span>
    <span style={{ color:valueColor||T.text,fontWeight:500 }}>{value}</span>
  </div>
);

const Etoiles = ({ note, onSelect, readonly=false, T }) => {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display:'flex',gap:6 }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ fontSize:28,cursor:readonly?'default':'pointer',color:i<=(hover||note)?T.gold:'#2A2D3A',transition:'color 0.1s' }}
          onClick={() => !readonly && onSelect && onSelect(i)}
          onMouseEnter={() => !readonly && setHover(i)}
          onMouseLeave={() => !readonly && setHover(0)}>★</span>
      ))}
    </div>
  );
};

function PoidsIndicator({ poids, T }) {
  const info = getPoidsInfo(poids);
  if (!info) return null;
  return (
    <div style={{ display:'flex',alignItems:'flex-start',gap:12,
      background:`${info.color}15`, border:`1.5px solid ${info.color}44`,
      borderRadius:10, padding:'12px 16px', marginBottom:14 }}>
      <span style={{ fontSize:26, flexShrink:0, marginTop:1 }}>{info.icon}</span>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:13, fontWeight:700, color:info.color, marginBottom:4 }}>
          {info.valide ? `Véhicule requis : ${info.label}` : info.label}
        </div>
        <div style={{ fontSize:12, color:T.muted, lineHeight:1.5 }}>{info.detail}</div>
        {info.valide && (
          <div style={{ display:'flex', gap:14, marginTop:8, flexWrap:'wrap' }}>
            <span style={{ fontSize:11, color: parseFloat(poids) <= POIDS_MAX_MOTO ? '#10B981' : T.muted, fontWeight: parseFloat(poids) <= POIDS_MAX_MOTO ? 700 : 400 }}>
              🛵 Moto : ≤ {POIDS_MAX_MOTO} kg
            </span>
            <span style={{ fontSize:11, color: parseFloat(poids) > POIDS_MAX_MOTO && parseFloat(poids) <= POIDS_MAX_VOITURE ? '#F59E0B' : T.muted, fontWeight: parseFloat(poids) > POIDS_MAX_MOTO ? 700 : 400 }}>
              🚗 Voiture : {POIDS_MAX_MOTO+0.1} – {POIDS_MAX_VOITURE} kg
            </span>
          </div>
        )}
        {!info.valide && (
          <div style={{ marginTop:8, fontSize:12, color:T.muted }}>
            💡 Vous pouvez déposer votre colis directement à l'entrepôt sans option domicile.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Profile Section ────────────────────────────────────────────────────────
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
    } catch(e) { setFieldErrors(e.response?.data||{ first_name:'Erreur serveur.' }); }
  };

  const handlePass = async e => {
    e.preventDefault(); setFieldErrors({}); setSuccess('');
    const err = {};
    if (!passData.old_password) err.old_password = 'Requis.';
    if (!passData.new_password||passData.new_password.length<8) err.new_password = 'Min. 8 caractères.';
    if (passData.new_password!==passData.confirm_password) err.confirm_password = 'Ne correspond pas.';
    if (Object.keys(err).length) { setFieldErrors(err); return; }
    try {
      await changePassword({ old_password:passData.old_password, new_password:passData.new_password });
      setSuccess('Mot de passe modifié !');
      setPassData({ old_password:'',new_password:'',confirm_password:'' });
      setTimeout(() => setSuccess(''), 3000);
    } catch(e) { setFieldErrors({ old_password:e.response?.data?.error||'Erreur.' }); }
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
      <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:'24px 28px',marginBottom:20,display:'flex',alignItems:'center',gap:20,boxShadow:`0 2px 8px ${T.shadow}` }}>
        <div style={{ width:64,height:64,borderRadius:'50%',background:`${accentColor}22`,border:`2px solid ${accentColor}55`,color:accentColor,fontWeight:800,fontSize:22,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'DM Mono',monospace" }}>{initials}</div>
        <div>
          <div style={{ fontSize:18,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>{profile?.first_name} {profile?.last_name}</div>
          <div style={{ fontSize:12,color:T.muted,marginBottom:8 }}>@{profile?.username}</div>
          <span style={{ fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:20,background:`${accentColor}22`,color:accentColor,border:`1px solid ${accentColor}44` }}>{roleBadge}</span>
        </div>
      </div>
      <div style={{ display:'flex',gap:4,marginBottom:20,background:T.surface,borderRadius:12,padding:4,border:`1px solid ${T.border}` }}>
        {['infos','password'].map(t => (
          <button key={t} onClick={() => { setActiveTab(t); setSuccess(''); setFieldErrors({}); }}
            style={{ flex:1,padding:'9px 0',borderRadius:9,border:'none',cursor:'pointer',fontSize:13,fontWeight:600,fontFamily:"'DM Sans',sans-serif",background:activeTab===t?accentColor:'transparent',color:activeTab===t?'#fff':T.muted }}>
            {t==='infos'?'📋 Mes informations':'🔒 Mot de passe'}
          </button>
        ))}
      </div>
      {success && <div style={{ background:`${T.success}18`,color:T.success,padding:'11px 16px',borderRadius:10,marginBottom:16,fontWeight:600,border:`1px solid ${T.success}33` }}>✅ {success}</div>}
      <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:28,boxShadow:`0 2px 8px ${T.shadow}` }}>
        {activeTab==='infos' && (
          <form onSubmit={handleSave} noValidate>
            <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
              <FInput label="Prénom"    name="first_name" value={formData.first_name} onChange={hC} error={fieldErrors.first_name} T={T}/>
              <FInput label="Nom"       name="last_name"  value={formData.last_name}  onChange={hC} error={fieldErrors.last_name}  T={T}/>
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
              <FInput label="Téléphone" name="telephone" value={formData.telephone} onChange={hC} placeholder="06XXXXXXXX" error={fieldErrors.telephone} T={T}/>
              <FInput label="Email"     name="email"     value={formData.email}     onChange={hC} type="email" error={fieldErrors.email} T={T}/>
            </div>
            <FInput label="Adresse"           name="adresse"           value={formData.adresse}           onChange={hC} error={fieldErrors.adresse} T={T}/>
            <FInput label="Date de naissance" name="date_de_naissence" value={formData.date_de_naissence} onChange={hC} type="date" T={T}/>
            <button type="submit" style={{ width:'100%',padding:'12px',background:accentColor,color:'#fff',border:'none',borderRadius:9,fontWeight:700,fontSize:14,cursor:'pointer',marginTop:4,fontFamily:"'DM Sans',sans-serif" }}>💾 Sauvegarder</button>
          </form>
        )}
        {activeTab==='password' && (
          <form onSubmit={handlePass} noValidate>
            <FInput label="Ancien mot de passe"  name="old_password"     value={passData.old_password}     onChange={hP} type="password" placeholder="Votre ancien mot de passe" error={fieldErrors.old_password}     T={T}/>
            <FInput label="Nouveau mot de passe" name="new_password"     value={passData.new_password}     onChange={hP} type="password" placeholder="Min. 8 caractères"         error={fieldErrors.new_password}     T={T}/>
            <FInput label="Confirmer"            name="confirm_password" value={passData.confirm_password} onChange={hP} type="password" placeholder="Répétez le mot de passe"   error={fieldErrors.confirm_password} T={T}/>
            <button type="submit" style={{ width:'100%',padding:'12px',background:accentColor,color:'#fff',border:'none',borderRadius:9,fontWeight:700,fontSize:14,cursor:'pointer',marginTop:4,fontFamily:"'DM Sans',sans-serif" }}>🔒 Changer le mot de passe</button>
          </form>
        )}
      </div>
    </div>
  );
}

// ── CommandeCard ───────────────────────────────────────────────────────────
function CommandeCard({ cmd, onCancel, onAvis, avisEnvoye, paiement, onTelecharger, full, T }) {
  const cfg = STATUT_CONFIG[cmd.statut]||{};
  const pai = PAIEMENT_STATUT[paiement?.statut]||{};
  const poidsInfo = cmd.poids ? getPoidsInfo(cmd.poids) : null;

  return (
    <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:'18px 22px',
      position:'relative',overflow:'hidden',boxShadow:`0 2px 8px ${T.shadow}`,transition:'background 0.3s,border 0.3s' }}>
      <div style={{ position:'absolute',top:0,left:0,right:0,height:2,background:cfg.dot||T.border }}/>
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14 }}>
        <span style={{ fontFamily:"'DM Mono',monospace",fontSize:13,color:T.accent,fontWeight:700 }}>Commande #{cmd.id}</span>
        <div style={{ display:'flex',gap:8,alignItems:'center' }}>
          {poidsInfo && poidsInfo.valide && (
            <span style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'3px 10px',borderRadius:20,
              background:`${poidsInfo.color}18`,color:poidsInfo.color,fontSize:11,fontWeight:600,border:`1px solid ${poidsInfo.color}33` }}>
              {poidsInfo.icon} {poidsInfo.label}
            </span>
          )}
          <Badge statut={cmd.statut}/>
        </div>
      </div>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4px 24px',marginBottom:full?14:0 }}>
        <CmdRow label="Colis"    value={cmd.description} T={T}/>
        {cmd.poids && <CmdRow label="Poids" value={`${cmd.poids} kg`} valueColor={T.info} T={T}/>}
        <CmdRow label="Prix"     value={`${cmd.prix_total} MAD`} valueColor={T.gold} T={T}/>
        {cmd.entrepot_depart_detail  && <CmdRow label="Départ"  value={`${cmd.entrepot_depart_detail.nom} — ${cmd.entrepot_depart_detail.ville}`}   T={T}/>}
        {cmd.entrepot_arrivee_detail && <CmdRow label="Arrivée" value={`${cmd.entrepot_arrivee_detail.nom} — ${cmd.entrepot_arrivee_detail.ville}`} T={T}/>}
        {cmd.livreur_nom && <CmdRow label="Livreur"  value={cmd.livreur_nom}                    valueColor={T.teal}      T={T}/>}
        {paiement        && <CmdRow label="Paiement" value={pai.label||paiement.statut_display} valueColor={pai.color}   T={T}/>}
        <CmdRow label="Date" value={new Date(cmd.date_creation).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})} T={T}/>
        {cmd.collecte_domicile  && <CmdRow label="Collecte"  value={`🚚 ${cmd.adresse_collecte}`}  valueColor={T.info} T={T}/>}
        {cmd.livraison_domicile && <CmdRow label="Livraison" value={`🏠 ${cmd.adresse_livraison}`} valueColor={T.info} T={T}/>}
      </div>
      {full && (
        <div style={{ paddingTop:12,borderTop:`1px solid ${T.border}`,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap' }}>
          {cmd.statut==='en_attente' && (
            <button style={{ padding:'7px 14px',background:'transparent',border:`1px solid ${T.danger}`,color:T.danger,borderRadius:8,fontWeight:600,fontSize:12,cursor:'pointer' }}
              onClick={() => onCancel(cmd.id)}>Annuler</button>
          )}
          {paiement?.statut==='paye' && (
            <button style={{ padding:'9px 14px',background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,fontWeight:600,cursor:'pointer',color:T.muted,fontSize:12 }}
              onClick={() => onTelecharger(paiement.id)}>📄 Facture PDF</button>
          )}
          {cmd.statut==='livre' && !avisEnvoye && (
            <button style={{ padding:'7px 14px',background:`${T.gold}18`,border:`1px solid ${T.gold}55`,color:T.gold,borderRadius:8,fontWeight:600,fontSize:12,cursor:'pointer' }}
              onClick={() => onAvis(cmd)}>⭐ Noter</button>
          )}
          {cmd.statut==='livre' && avisEnvoye && (
            <span style={{ fontSize:12,color:T.success,fontWeight:600 }}>✅ Avis envoyé</span>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main ClientDashboard ───────────────────────────────────────────────────
function ClientDashboard() {
  const [isDark, setIsDark] = useState(() => {
    const s = localStorage.getItem('delivtrack_theme');
    return s ? s==='dark' : true;
  });
  const toggleTheme = () => setIsDark(p => {
    localStorage.setItem('delivtrack_theme', p?'light':'dark');
    return !p;
  });
  const T = isDark ? DARK : LIGHT;

  const [commandes,   setCommandes]   = useState([]);
  const [paiements,   setPaiements]   = useState([]);
  const [entrepots,   setEntrepots]   = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeTab,   setActiveTab]   = useState('dashboard');
  const [filtre,      setFiltre]      = useState('tous');
  const [showForm,    setShowForm]    = useState(false);
  const [success,     setSuccess]     = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [cancelId,    setCancelId]    = useState(null);
  const [chatOpen,    setChatOpen]    = useState(false);
  const [avisModal,   setAvisModal]   = useState(null);
  const [avisForm,    setAvisForm]    = useState({ note:0, commentaire:'' });
  const [avisEnvoyes, setAvisEnvoyes] = useState([]);
  const [prixCalcule, setPrixCalcule] = useState(null);
  const [calculPrix,  setCalculPrix]  = useState(false);

  // ✅ NOUVEAU : message d'erreur du calcul prix visible
  const [prixErreur,  setPrixErreur]  = useState('');

  const [time,  setTime]  = useState(new Date());
  const [pulse, setPulse] = useState(false);
  const navigate = useNavigate();

  const prenom   = localStorage.getItem('prenom')   || '';
  const nom      = localStorage.getItem('nom')      || '';
  const username = localStorage.getItem('username') || '';

  const [formData, setFormData] = useState({
    description:'', poids:'',
    entrepot_depart:'', entrepot_arrivee:'',
    collecte_domicile:false, livraison_domicile:false,
    adresse_collecte:'', adresse_livraison:'', mode_paiement:'cash',
  });

  useEffect(() => {
    const s = document.createElement('style'); s.textContent = FONTS; document.head.appendChild(s);
    const t = setInterval(() => { setTime(new Date()); setPulse(p => !p); }, 1000);
    return () => clearInterval(t);
  }, []);

  const fetchData = async () => {
    try {
      const [cmdRes, avisRes, entRes] = await Promise.all([
        api.get('/commandes/').catch(e => { console.error('commandes:', e.response?.status); return { data:[] }; }),
        api.get('/avis/').catch(e => { console.error('avis:', e.response?.status); return { data:[] }; }),
        api.get('/entrepots/entrepots/').catch(e => { console.error('entrepots:', e.response?.status); return { data:[] }; }),
      ]);
      setCommandes(Array.isArray(cmdRes.data) ? cmdRes.data : cmdRes.data.results||[]);
      setAvisEnvoyes(Array.isArray(avisRes.data) ? avisRes.data.map(a => a.commande) : []);
      setPaiements([]);
      setEntrepots(Array.isArray(entRes.data) ? entRes.data : entRes.data.results||[]);
    } catch(err) {
      if (err.response?.status===401) { localStorage.clear(); navigate('/login'); }
    } finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  // ✅ FIX : Calcul prix avec affichage de l'erreur si tarif introuvable
  useEffect(() => {
    const calc = async () => {
      if (!formData.entrepot_depart || !formData.entrepot_arrivee || formData.entrepot_depart===formData.entrepot_arrivee) {
        setPrixCalcule(null);
        setPrixErreur('');
        return;
      }
      const poidsInfo = getPoidsInfo(formData.poids);
      if (!poidsInfo || !poidsInfo.valide) {
        setPrixCalcule(null);
        setPrixErreur('');
        return;
      }

      setCalculPrix(true);
      setPrixErreur(''); // reset erreur avant chaque calcul

      try {
        const res = await api.post('/commandes/calculer-prix/', {
          entrepot_depart_id:  formData.entrepot_depart,
          entrepot_arrivee_id: formData.entrepot_arrivee,
          collecte_domicile:   formData.collecte_domicile,
          livraison_domicile:  formData.livraison_domicile,
          poids:               parseFloat(formData.poids)||1,
        });
        setPrixCalcule(res.data);
        setPrixErreur('');
      } catch(err) {
        // ✅ FIX PRINCIPAL : afficher l'erreur au lieu de la cacher silencieusement
        setPrixCalcule(null);
        const msg = err.response?.data?.error || 'Impossible de calculer le prix pour ce trajet.';
        setPrixErreur(msg);
      } finally {
        setCalculPrix(false);
      }
    };
    calc();
  }, [formData.entrepot_depart, formData.entrepot_arrivee, formData.collecte_domicile, formData.livraison_domicile, formData.poids]);

  const handleChange = e => {
    const val = e.target.type==='checkbox' ? e.target.checked : e.target.value;
    setFormData({...formData, [e.target.name]:val});
    setFieldErrors(p => ({...p, [e.target.name]:''}));
  };

  const validate = () => {
    const e = {};
    if (!formData.description.trim()) e.description = 'Description requise.';
    if (!formData.poids || parseFloat(formData.poids) <= 0) {
      e.poids = 'Poids requis (> 0 kg).';
    } else {
      const poidsInfo = getPoidsInfo(formData.poids);
      if (!poidsInfo.valide) {
        e.poids = `Poids non supporté. Maximum ${POIDS_MAX_VOITURE} kg pour la collecte/livraison à domicile.`;
      }
    }
    if (!formData.entrepot_depart)  e.entrepot_depart  = 'Entrepôt de départ requis.';
    if (!formData.entrepot_arrivee) e.entrepot_arrivee = "Entrepôt d'arrivée requis.";
    if (formData.entrepot_depart===formData.entrepot_arrivee && formData.entrepot_depart) e.entrepot_arrivee = 'Doit être différent.';
    if (formData.collecte_domicile  && !formData.adresse_collecte.trim())  e.adresse_collecte  = 'Adresse requise.';
    if (formData.livraison_domicile && !formData.adresse_livraison.trim()) e.adresse_livraison = 'Adresse requise.';
    if (!prixCalcule) e.general = prixErreur || 'Impossible de calculer le prix. Vérifiez que le tarif existe pour ce trajet.';
    return e;
  };

  const handleSubmit = async ev => {
    ev.preventDefault(); setFieldErrors({}); setSuccess('');
    const errors = validate();
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    setSubmitting(true);
    try {
      await api.post('/commandes/', {
        description:        formData.description,
        poids:              parseFloat(formData.poids),
        entrepot_depart:    formData.entrepot_depart,
        entrepot_arrivee:   formData.entrepot_arrivee,
        collecte_domicile:  formData.collecte_domicile,
        livraison_domicile: formData.livraison_domicile,
        adresse_collecte:   formData.adresse_collecte,
        adresse_livraison:  formData.adresse_livraison||'',
        mode_paiement:      formData.mode_paiement,
      });
      setSuccess('Commande ajoutée avec succès !');
      setFormData({ description:'',poids:'',entrepot_depart:'',entrepot_arrivee:'',collecte_domicile:false,livraison_domicile:false,adresse_collecte:'',adresse_livraison:'',mode_paiement:'cash' });
      setPrixCalcule(null);
      setPrixErreur('');
      setShowForm(false);
      fetchData();
    } catch(err) {
      setFieldErrors(err.response?.data||{ general:'Erreur serveur.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async id => {
    try { await api.patch(`/commandes/${id}/statut/`,{ statut:'annule' }); setCancelId(null); fetchData(); }
    catch { alert("Erreur lors de l'annulation."); }
  };

  const handleEnvoyerAvis = async () => {
    if (avisForm.note===0) { alert('Sélectionnez une note !'); return; }
    try {
      await api.post('/avis/',{ commande:avisModal.id, note:avisForm.note, commentaire:avisForm.commentaire, livreur:avisModal.livreur });
      setSuccess('Avis envoyé !'); setAvisModal(null); setAvisForm({ note:0,commentaire:'' }); fetchData();
      setTimeout(() => setSuccess(''), 3000);
    } catch(err) { alert(err.response?.data?.non_field_errors?.[0]||'Erreur.'); }
  };

  const handleTelechargerFacture = async id => {
    try {
      const res = await api.get(`/paiements/${id}/facture-pdf/`,{ responseType:'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href=url; a.setAttribute('download',`facture_${id}.pdf`);
      document.body.appendChild(a); a.click(); a.remove();
    } catch { alert('Facture non disponible.'); }
  };

  const commandeEnCours   = commandes.find(c => c.statut==='en_cours' && c.livreur);
  const getPaiement       = id => paiements.find(p => p.commande===id);
  const commandesFiltrees = filtre==='tous' ? commandes : commandes.filter(c => c.statut===filtre);
  const count             = s => commandes.filter(c => c.statut===s).length;

  const poidsActuelInfo = getPoidsInfo(formData.poids);
  const poidsValide     = poidsActuelInfo?.valide === true;
  const poidsDepasse    = formData.poids && parseFloat(formData.poids) > POIDS_MAX_VOITURE;

  const STATUTS_AVEC_COULEURS = [
    { key:'tous',       label:'Toutes',     color:T.muted   },
    { key:'en_attente', label:'En attente', color:T.warning },
    { key:'en_cours',   label:'En cours',   color:T.info    },
    { key:'livre',      label:'Livrées',    color:T.success },
    { key:'annule',     label:'Annulées',   color:T.danger  },
  ];

  const NAV = [
    { key:'dashboard', label:'Tableau de bord',    icon:'⬡' },
    { key:'commandes', label:'Mes commandes',       icon:'📦' },
    ...(commandeEnCours ? [{ key:'tracking', label:'Suivre ma livraison', icon:'📍' }] : []),
    { key:'profile',   label:'Mon profil',          icon:'👤' },
  ];

  return (
    <div style={{ display:'flex',minHeight:'100vh',background:T.bg,fontFamily:"'DM Sans','Segoe UI',sans-serif",color:T.text,transition:'background 0.3s,color 0.3s' }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width:220,background:T.surface,borderRight:`1px solid ${T.border}`,display:'flex',flexDirection:'column',position:'sticky',top:0,height:'100vh',overflowY:'auto',transition:'background 0.3s,border 0.3s' }}>
        <div style={{ padding:'24px 20px 20px',borderBottom:`1px solid ${T.border}` }}>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <div style={{ width:34,height:34,borderRadius:10,background:`linear-gradient(135deg,${T.accent},${T.gold})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16 }}>🚚</div>
            <div>
              <div style={{ fontFamily:"'Sora',monospace",fontWeight:700,fontSize:13,color:T.text }}>DelivTrack</div>
              <div style={{ fontSize:9,color:T.muted,letterSpacing:'0.12em' }}>ESPACE CLIENT</div>
            </div>
          </div>
        </div>
        <div style={{ padding:'12px 14px 8px' }}>
          <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:'12px 14px',display:'flex',alignItems:'center',gap:10 }}>
            <Avatar initials={`${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase()} size={36}/>
            <div>
              <div style={{ fontSize:12,fontWeight:600,color:T.text }}>{prenom} {nom}</div>
              <div style={{ fontSize:10,color:T.muted }}>@{username}</div>
              <div style={{ background:`${T.teal}22`,color:T.teal,fontSize:9,fontWeight:700,padding:'2px 8px',borderRadius:20,marginTop:4,display:'inline-block',border:`1px solid ${T.teal}33` }}>Client</div>
            </div>
          </div>
        </div>
        <nav style={{ padding:'4px 10px',flex:1 }}>
          {NAV.map(item => (
            <button key={item.key} onClick={() => setActiveTab(item.key)}
              style={{ display:'flex',alignItems:'center',gap:9,width:'100%',padding:'9px 12px',borderRadius:8,border:'none',cursor:'pointer',fontSize:12,
                fontWeight:activeTab===item.key?600:400,
                background:activeTab===item.key?(item.key==='tracking'?`${T.teal}18`:T.accentSoft):'transparent',
                color:activeTab===item.key?(item.key==='tracking'?T.teal:T.accent):T.muted,
                borderLeft:activeTab===item.key?`3px solid ${item.key==='tracking'?T.teal:T.accent}`:'3px solid transparent',
                marginBottom:2,textAlign:'left',transition:'all 0.15s',fontFamily:"'DM Sans',sans-serif" }}>
              <span>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <button onClick={() => { localStorage.clear(); navigate('/login'); }}
          style={{ display:'flex',alignItems:'center',gap:9,padding:'12px 22px',border:'none',background:'transparent',color:T.danger,fontSize:12,fontWeight:500,cursor:'pointer',borderTop:`1px solid ${T.border}`,fontFamily:"'DM Sans',sans-serif" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Déconnexion
        </button>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex:1,overflowY:'auto' }}>
        <header style={{ padding:'14px 28px',borderBottom:`1px solid ${T.border}`,background:T.surface,position:'sticky',top:0,zIndex:10,display:'flex',alignItems:'center',justifyContent:'space-between',transition:'background 0.3s,border 0.3s' }}>
          <div>
            <h1 style={{ margin:0,fontSize:18,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>{NAV.find(n=>n.key===activeTab)?.label||'Dashboard'}</h1>
            <div style={{ fontSize:11,color:T.muted,marginTop:2,textTransform:'capitalize' }}>{new Date().toLocaleDateString('fr-MA',{weekday:'long',day:'numeric',month:'long'})}</div>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <ThemeToggle isDark={isDark} toggle={toggleTheme} T={T}/>
            <div style={{ fontFamily:"'DM Mono',monospace",fontSize:11,color:T.teal,background:T.tealSoft,padding:'5px 12px',borderRadius:20,border:`1px solid ${T.teal}33`,display:'flex',alignItems:'center',gap:7 }}>
              <span style={{ width:6,height:6,borderRadius:'50%',background:T.teal,boxShadow:`0 0 5px ${T.teal}`,opacity:pulse?1:0.3,transition:'opacity 0.5s',display:'inline-block' }}/>
              {time.toLocaleTimeString('fr-MA',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
            </div>
          </div>
        </header>

        <div style={{ padding:'24px 28px' }}>
          {success && <div style={{ background:`${T.success}18`,color:T.success,padding:'11px 16px',borderRadius:10,marginBottom:20,fontWeight:600,border:`1px solid ${T.success}33` }}>✅ {success}</div>}

          {/* ── Dashboard ── */}
          {activeTab==='dashboard' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24 }}>
                <div>
                  <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Bonjour, {prenom} 👋</h1>
                  <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>Voici un résumé de vos activités</p>
                </div>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:24 }}>
                <StatCard label="Total"      value={commandes.length}    color={T.accent}  icon="📦" T={T}/>
                <StatCard label="En attente" value={count('en_attente')} color={T.warning} icon="⏳" T={T}/>
                <StatCard label="En cours"   value={count('en_cours')}   color={T.info}    icon="🚚" T={T}/>
                <StatCard label="Livrées"    value={count('livre')}      color={T.success} icon="✓"  T={T}/>
              </div>
              {commandeEnCours && (
                <div style={{ background:`${T.info}12`,border:`1px solid ${T.info}44`,borderRadius:14,padding:'16px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
                  <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                    <span style={{ fontSize:28 }}>🚚</span>
                    <div>
                      <div style={{ fontWeight:700,fontSize:14,color:T.text }}>Commande #{commandeEnCours.id} en cours de livraison</div>
                      <div style={{ fontSize:12,color:T.muted,marginTop:2 }}>Livreur : {commandeEnCours.livreur_nom}</div>
                    </div>
                  </div>
                  <button style={{ padding:'9px 16px',background:T.info,color:'#fff',border:'none',borderRadius:9,fontWeight:700,fontSize:12,cursor:'pointer' }} onClick={() => setActiveTab('tracking')}>📍 Suivre en temps réel</button>
                </div>
              )}
              <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:'20px 24px',boxShadow:`0 2px 8px ${T.shadow}` }}>
                <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16 }}>
                  <h2 style={{ margin:0,fontSize:14,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Dernières commandes</h2>
                  {commandes.length>3 && <button style={{ background:'transparent',border:'none',color:T.teal,fontWeight:600,fontSize:12,cursor:'pointer' }} onClick={() => setActiveTab('commandes')}>Voir tout →</button>}
                </div>
                {commandes.length===0
                  ? <p style={{ color:T.muted,fontSize:13 }}>Aucune commande pour le moment.</p>
                  : commandes.slice(0,3).map(cmd => (
                      <CommandeCard key={cmd.id} cmd={cmd} onCancel={id=>setCancelId(id)}
                        onAvis={c=>{ setAvisModal(c); setAvisForm({ note:0,commentaire:'' }); }}
                        avisEnvoye={avisEnvoyes.includes(cmd.id)} paiement={getPaiement(cmd.id)}
                        onTelecharger={handleTelechargerFacture} T={T}/>
                    ))
                }
              </div>
            </div>
          )}

          {/* ── Commandes ── */}
          {activeTab==='commandes' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24 }}>
                <div>
                  <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Mes commandes</h1>
                  <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{commandes.length} commande(s)</p>
                </div>
                <button style={{ padding:'9px 16px',background:showForm?T.surface:T.accent,border:showForm?`1px solid ${T.border}`:'none',color:showForm?T.muted:'#fff',borderRadius:9,fontWeight:700,fontSize:12,cursor:'pointer' }}
                  onClick={() => {
                    setShowForm(!showForm);
                    setSuccess('');
                    setFieldErrors({});
                    setPrixCalcule(null);
                    setPrixErreur(''); // ✅ reset erreur à l'ouverture/fermeture
                  }}>
                  {showForm?'✕ Annuler':'+ Nouvelle commande'}
                </button>
              </div>

              {showForm && (
                <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:'22px 24px',marginBottom:20,boxShadow:`0 2px 8px ${T.shadow}` }}>
                  <h3 style={{ margin:'0 0 18px',fontSize:14,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>📦 Nouvelle commande</h3>
                  <form onSubmit={handleSubmit} noValidate>
                    {fieldErrors.general && (
                      <div style={{ background:`${T.danger}18`,color:T.danger,padding:'10px 14px',borderRadius:9,marginBottom:14,fontSize:13,border:`1px solid ${T.danger}33` }}>⚠ {fieldErrors.general}</div>
                    )}

                    <FInput label="Description du colis" name="description" value={formData.description}
                      onChange={handleChange} placeholder="Ex: Documents, vêtements..." error={fieldErrors.description} T={T}/>

                    <div style={{ marginBottom:14 }}>
                      <label style={{ display:'block',fontSize:10,fontWeight:700,color:T.muted,marginBottom:6,letterSpacing:'0.07em',textTransform:'uppercase' }}>
                        ⚖️ Poids du colis (kg)
                      </label>
                      <div style={{ display:'flex',gap:10,alignItems:'center' }}>
                        <input
                          type="number" name="poids" value={formData.poids}
                          onChange={handleChange} placeholder="Ex: 5.5"
                          min="0.1" step="0.1"
                          style={{ flex:1,padding:'10px 14px',background:T.surface,
                            border:`1.5px solid ${fieldErrors.poids || poidsDepasse ? T.danger : poidsValide ? T.success : T.border}`,
                            borderRadius:9,fontSize:13,color:T.text,outline:'none',boxSizing:'border-box' }}/>
                        {formData.poids && parseFloat(formData.poids) > 0 && (
                          <div style={{ display:'flex',alignItems:'center',gap:6,padding:'8px 14px',borderRadius:9,whiteSpace:'nowrap',flexShrink:0,
                            background: poidsDepasse ? `${T.danger}15` : poidsValide && parseFloat(formData.poids) <= POIDS_MAX_MOTO ? '#10B98118' : '#F59E0B18',
                            border:`1px solid ${poidsDepasse ? T.danger+'44' : parseFloat(formData.poids) <= POIDS_MAX_MOTO ? '#10B98144' : '#F59E0B44'}` }}>
                            <span style={{ fontSize:18 }}>
                              {poidsDepasse ? '❌' : parseFloat(formData.poids) <= POIDS_MAX_MOTO ? '🛵' : '🚗'}
                            </span>
                            <span style={{ fontSize:12,fontWeight:700,
                              color: poidsDepasse ? T.danger : parseFloat(formData.poids) <= POIDS_MAX_MOTO ? '#10B981' : '#F59E0B' }}>
                              {poidsDepasse ? 'Non supporté' : parseFloat(formData.poids) <= POIDS_MAX_MOTO ? 'Moto' : 'Voiture'}
                            </span>
                          </div>
                        )}
                      </div>
                      {fieldErrors.poids && <span style={{ color:T.danger,fontSize:11,marginTop:4,display:'block' }}>⚠ {fieldErrors.poids}</span>}
                      <div style={{ fontSize:11,color:T.muted,marginTop:5 }}>
                        🛵 Moto : ≤ {POIDS_MAX_MOTO} kg &nbsp;|&nbsp; 🚗 Voiture : {POIDS_MAX_MOTO+0.1} – {POIDS_MAX_VOITURE} kg
                      </div>
                    </div>

                    {formData.poids && parseFloat(formData.poids) > 0 && (
                      <PoidsIndicator poids={formData.poids} T={T}/>
                    )}

                    {poidsDepasse && (
                      <div style={{ background:`${T.danger}12`,border:`1px solid ${T.danger}44`,borderRadius:10,padding:'14px 16px',marginBottom:14 }}>
                        <div style={{ fontSize:13,fontWeight:700,color:T.danger,marginBottom:6 }}>
                          ❌ Ce poids n'est pas supporté pour la collecte ou la livraison à domicile
                        </div>
                        <div style={{ fontSize:12,color:T.muted,lineHeight:1.6 }}>
                          • 🛵 <strong>Moto</strong> : jusqu'à <strong>{POIDS_MAX_MOTO} kg</strong><br/>
                          • 🚗 <strong>Voiture</strong> : jusqu'à <strong>{POIDS_MAX_VOITURE} kg</strong><br/>
                          • 💡 Pour un colis de <strong>{formData.poids} kg</strong>, veuillez déposer votre colis directement à l'entrepôt de départ.
                        </div>
                      </div>
                    )}

                    <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 }}>
                      <FSelect label="🏭 Entrepôt de départ"  name="entrepot_depart"  value={formData.entrepot_depart}  onChange={handleChange} T={T}>
                        <option value="">-- Choisir --</option>
                        {entrepots.map(e => <option key={e.id} value={e.id}>{e.nom} — {e.ville_nom}</option>)}
                      </FSelect>
                      <FSelect label="🏭 Entrepôt d'arrivée" name="entrepot_arrivee" value={formData.entrepot_arrivee} onChange={handleChange} T={T}>
                        <option value="">-- Choisir --</option>
                        {entrepots.filter(e => e.id!==parseInt(formData.entrepot_depart)).map(e => <option key={e.id} value={e.id}>{e.nom} — {e.ville_nom}</option>)}
                      </FSelect>
                    </div>
                    {fieldErrors.entrepot_depart  && <span style={{ color:T.danger,fontSize:11,display:'block',marginTop:-10,marginBottom:10 }}>⚠ {fieldErrors.entrepot_depart}</span>}
                    {fieldErrors.entrepot_arrivee && <span style={{ color:T.danger,fontSize:11,display:'block',marginTop:-10,marginBottom:10 }}>⚠ {fieldErrors.entrepot_arrivee}</span>}

                    <div style={{ background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,padding:'14px 16px',marginBottom:14 }}>
                      <div style={{ fontSize:11,fontWeight:700,color:T.muted,letterSpacing:'0.07em',textTransform:'uppercase',marginBottom:10 }}>⚙️ Options de service</div>
                      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                        <label style={{ display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:13,color:T.text }}>
                          <input type="checkbox" name="collecte_domicile" checked={formData.collecte_domicile} onChange={handleChange} style={{ accentColor:T.accent }}/>
                          🚚 Collecte à domicile <span style={{ marginLeft:'auto',color:T.accent,fontWeight:700,fontSize:12 }}>+20 MAD</span>
                        </label>
                        <label style={{ display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:13,color:T.text }}>
                          <input type="checkbox" name="livraison_domicile" checked={formData.livraison_domicile} onChange={handleChange} style={{ accentColor:T.accent }}/>
                          🏠 Livraison à domicile <span style={{ marginLeft:'auto',color:T.accent,fontWeight:700,fontSize:12 }}>+20 MAD</span>
                        </label>
                      </div>
                    </div>

                    {formData.collecte_domicile  && <FInput label="📍 Adresse de collecte"  name="adresse_collecte"  value={formData.adresse_collecte}  onChange={handleChange} error={fieldErrors.adresse_collecte}  T={T}/>}
                    {formData.livraison_domicile && <FInput label="📍 Adresse de livraison" name="adresse_livraison" value={formData.adresse_livraison} onChange={handleChange} error={fieldErrors.adresse_livraison} T={T}/>}

                    {/* Calcul en cours */}
                    {calculPrix && (
                      <div style={{ background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,padding:'12px 16px',marginBottom:14,fontSize:13,color:T.muted }}>
                        ⏳ Calcul du prix en cours...
                      </div>
                    )}

                    {/* ✅ FIX : Affichage de l'erreur de tarif */}
                    {prixErreur && !calculPrix && (
                      <div style={{ background:`${T.danger}12`,border:`1px solid ${T.danger}44`,borderRadius:10,padding:'14px 16px',marginBottom:14 }}>
                        <div style={{ fontSize:13,fontWeight:700,color:T.danger,marginBottom:4 }}>
                          ❌ Tarif introuvable
                        </div>
                        <div style={{ fontSize:12,color:T.muted,lineHeight:1.6 }}>
                          {prixErreur}
                        </div>
                        <div style={{ fontSize:12,color:T.muted,marginTop:8 }}>
                          💡 Contactez l'administrateur pour configurer le tarif de ce trajet.
                        </div>
                      </div>
                    )}

                    {/* Récapitulatif prix */}
                    {prixCalcule && !calculPrix && (
                      <div style={{ background:`${T.success}12`,border:`1px solid ${T.success}33`,borderRadius:10,padding:'14px 16px',marginBottom:14 }}>
                        <div style={{ fontSize:11,fontWeight:700,color:T.success,letterSpacing:'0.07em',textTransform:'uppercase',marginBottom:10 }}>💰 Récapitulatif du prix</div>
                        <div style={{ display:'flex',justifyContent:'space-between',fontSize:13,color:T.muted,marginBottom:4 }}><span>Prix de base</span><span style={{ color:T.text }}>{prixCalcule.prix_base} MAD</span></div>
                        {prixCalcule.prix_collecte_domicile  > 0 && <div style={{ display:'flex',justifyContent:'space-between',fontSize:13,color:T.muted,marginBottom:4 }}><span>Collecte domicile</span><span style={{ color:T.text }}>+{prixCalcule.prix_collecte_domicile} MAD</span></div>}
                        {prixCalcule.prix_livraison_domicile > 0 && <div style={{ display:'flex',justifyContent:'space-between',fontSize:13,color:T.muted,marginBottom:4 }}><span>Livraison domicile</span><span style={{ color:T.text }}>+{prixCalcule.prix_livraison_domicile} MAD</span></div>}
                        <div style={{ display:'flex',justifyContent:'space-between',fontSize:15,fontWeight:700,color:T.success,borderTop:`1px solid ${T.border}`,paddingTop:8,marginTop:4 }}><span>Total</span><span>{prixCalcule.prix_total} MAD</span></div>
                        {prixCalcule.type_vehicule_label && (
                          <div style={{ marginTop:10,paddingTop:10,borderTop:`1px solid ${T.border}`,fontSize:12,color:T.muted }}>
                            Véhicule assigné : <strong style={{ color:T.text }}>{prixCalcule.type_vehicule_label}</strong>
                          </div>
                        )}
                      </div>
                    )}

                    <button type="submit"
                      style={{ width:'100%',padding:'12px',border:'none',borderRadius:9,fontWeight:700,fontSize:14,fontFamily:"'DM Sans',sans-serif",
                        background: poidsDepasse ? T.danger : prixCalcule ? T.accent : T.border,
                        color:'#fff',
                        cursor: poidsDepasse || submitting || !prixCalcule ? 'not-allowed' : 'pointer',
                        opacity: poidsDepasse || !prixCalcule ? 0.5 : 1 }}
                      disabled={submitting || !prixCalcule || poidsDepasse}>
                      {poidsDepasse
                        ? '❌ Poids non supporté pour la livraison à domicile'
                        : submitting ? 'Envoi...'
                        : prixCalcule ? `📤 Commander — ${prixCalcule.prix_total} MAD`
                        : prixErreur  ? '❌ Tarif non configuré pour ce trajet'
                        : '⏳ Calcul du prix...'
                      }
                    </button>
                  </form>
                </div>
              )}

              <div style={{ display:'flex',gap:8,marginBottom:20,flexWrap:'wrap' }}>
                {STATUTS_AVEC_COULEURS.map(s => (
                  <button key={s.key} onClick={() => setFiltre(s.key)}
                    style={{ padding:'7px 14px',borderRadius:8,cursor:'pointer',fontSize:12,fontWeight:600,
                      background:filtre===s.key?`${s.color}22`:T.card,color:filtre===s.key?s.color:T.muted,
                      border:filtre===s.key?`1px solid ${s.color}55`:`1px solid ${T.border}`,
                      display:'flex',alignItems:'center',gap:6,fontFamily:"'DM Sans',sans-serif" }}>
                    {s.label}
                    <span style={{ background:filtre===s.key?`${s.color}33`:T.border,borderRadius:20,padding:'1px 7px',fontSize:10,fontWeight:700 }}>
                      {s.key==='tous'?commandes.length:count(s.key)}
                    </span>
                  </button>
                ))}
              </div>

              {loading ? <div style={{ textAlign:'center',padding:40,color:T.muted }}>Chargement...</div>
              : commandesFiltrees.length===0 ? <EmptyState icon="📦" text="Aucune commande trouvée" T={T}/>
              : <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
                  {commandesFiltrees.map(cmd => (
                    <CommandeCard key={cmd.id} cmd={cmd} onCancel={id=>setCancelId(id)}
                      onAvis={c=>{ setAvisModal(c); setAvisForm({ note:0,commentaire:'' }); }}
                      avisEnvoye={avisEnvoyes.includes(cmd.id)} paiement={getPaiement(cmd.id)}
                      onTelecharger={handleTelechargerFacture} full T={T}/>
                  ))}
                </div>
              }
            </div>
          )}

          {/* ── Tracking ── */}
          {activeTab==='tracking' && (
            <div>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24 }}>
                <div>
                  <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>📍 Suivre ma livraison</h1>
                  <p style={{ margin:'4px 0 0',color:T.muted,fontSize:13 }}>{commandeEnCours?`Commande #${commandeEnCours.id} — Livreur : ${commandeEnCours.livreur_nom}`:'Aucune livraison en cours'}</p>
                </div>
              </div>
              {commandeEnCours
                ? <div style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:14,overflow:'hidden' }}><TrackingMap role="client" commandeId={commandeEnCours.id}/></div>
                : <EmptyState icon="🚚" text="Aucune livraison en cours pour le moment." T={T}/>
              }
            </div>
          )}

          {/* ── Profil ── */}
          {activeTab==='profile' && <ProfileSection accentColor={T.teal} roleBadge="👤 Client" T={T}/>}
        </div>
      </main>

      <button onClick={() => setChatOpen(!chatOpen)}
        style={{ position:'fixed',bottom:24,right:24,background:T.accent,color:'#fff',border:'none',borderRadius:'50%',width:52,height:52,fontSize:20,cursor:'pointer',boxShadow:`0 4px 16px ${T.accent}55`,zIndex:1999,display:'flex',alignItems:'center',justifyContent:'center' }}>
        💬
      </button>
     <Chat isOpen={chatOpen} onClose={() => setChatOpen(false)} isDark={isDark}/>

      {cancelId && (
        <Modal onClose={() => setCancelId(null)} T={T}>
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:40,marginBottom:10 }}>⚠️</div>
            <h3 style={{ margin:'0 0 8px',fontSize:16,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Annuler la commande ?</h3>
            <p style={{ color:T.muted,fontSize:13,marginBottom:20 }}>Cette action est irréversible.</p>
            <div style={{ display:'flex',gap:10 }}>
              <button style={{ flex:1,padding:'10px',background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,fontWeight:600,cursor:'pointer',color:T.muted }} onClick={() => setCancelId(null)}>Retour</button>
              <button style={{ flex:1,padding:'10px',background:T.danger,border:'none',borderRadius:9,fontWeight:700,cursor:'pointer',color:'#fff' }} onClick={() => handleCancel(cancelId)}>Confirmer</button>
            </div>
          </div>
        </Modal>
      )}

      {avisModal && (
        <Modal onClose={() => setAvisModal(null)} T={T}>
          <h3 style={{ margin:'0 0 8px',fontSize:16,fontWeight:700,color:T.text,fontFamily:"'Sora',sans-serif" }}>Noter la livraison</h3>
          <p style={{ color:T.muted,fontSize:13,marginBottom:16 }}>Commande <span style={{ color:T.accent }}>#{avisModal.id}</span>{avisModal.livreur_nom&&` — ${avisModal.livreur_nom}`}</p>
          <div style={{ display:'flex',justifyContent:'center',marginBottom:8 }}>
            <Etoiles note={avisForm.note} onSelect={n=>setAvisForm(p=>({...p,note:n}))} T={T}/>
          </div>
          <p style={{ textAlign:'center',color:T.muted,fontSize:12,marginBottom:14 }}>
            {['','Très mauvais','Mauvais','Correct','Bien','Excellent !'][avisForm.note]||'Sélectionnez une note'}
          </p>
          <textarea style={{ width:'100%',padding:'10px 14px',background:T.surface,border:`1.5px solid ${T.border}`,borderRadius:9,fontSize:13,color:T.text,outline:'none',resize:'none',height:72,marginBottom:16,boxSizing:'border-box',transition:'background 0.3s,border 0.3s' }}
            placeholder="Commentaire optionnel..." value={avisForm.commentaire}
            onChange={e=>setAvisForm(p=>({...p,commentaire:e.target.value}))}/>
          <div style={{ display:'flex',gap:10 }}>
            <button style={{ flex:1,padding:'10px',background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,fontWeight:600,cursor:'pointer',color:T.muted }} onClick={() => setAvisModal(null)}>Annuler</button>
            <button style={{ flex:1,padding:'10px',background:T.gold,border:'none',borderRadius:9,fontWeight:700,cursor:'pointer',color:'#fff',opacity:avisForm.note>0?1:0.5 }} onClick={handleEnvoyerAvis} disabled={avisForm.note===0}>Envoyer l'avis</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ClientDashboard;