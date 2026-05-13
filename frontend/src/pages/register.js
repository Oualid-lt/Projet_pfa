import React, { useState, useEffect } from 'react';
import { registerUser } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';

// ── Design Tokens (identiques aux dashboards admin & client) ───────────────
const DARK = {
  bg:'#0A0C14', surface:'#10131F', card:'#151929', border:'#1E2436',
  accent:'#E8472A', teal:'#00D4AA', gold:'#F5A623', info:'#4A90D9',
  text:'#F0F2FF', muted:'#6B7194',
  success:'#2ECC71', successSoft:'#2ECC7115',
  danger:'#E74C3C',
  shadow:'rgba(0,0,0,0.5)',
};
const LIGHT = {
  bg:'#F0F4FF', surface:'#FFFFFF', card:'#FFFFFF', border:'#E2E8F4',
  accent:'#E8472A', teal:'#00A88A', gold:'#D4880A', info:'#2563EB',
  text:'#0F172A', muted:'#94A3B8',
  success:'#16A34A', successSoft:'#16A34A12',
  danger:'#DC2626',
  shadow:'rgba(15,23,42,0.10)',
};

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@500&display=swap');*,*::before,*::after{box-sizing:border-box}`;

const genererUsername = (prenom, role) => {
  const nb = Math.floor(Math.random() * 990) + 10;
  return `${prenom.toLowerCase().trim().replace(/\s+/g,'')}${nb}_${role}`;
};

// ── Field ──────────────────────────────────────────────────────────────────
const Field = ({ label, name, type='text', placeholder, value, onChange, error, icon, T }) => (
  <div style={{ marginBottom:14 }}>
    <label style={{ display:'block', fontSize:11, fontWeight:700, color:T.muted, marginBottom:6, letterSpacing:'0.08em', textTransform:'uppercase', fontFamily:"'DM Sans',sans-serif" }}>
      {label}
    </label>
    <div style={{ position:'relative' }}>
      <span style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', fontSize:14, pointerEvents:'none' }}>{icon}</span>
      <input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
        style={{
          width:'100%', padding:'10px 13px 10px 40px',
          background:T.surface, border:`1.5px solid ${error ? T.danger : T.border}`,
          borderRadius:9, fontSize:13, color:T.text, outline:'none',
          boxSizing:'border-box', fontFamily:"'DM Sans',sans-serif",
          transition:'border-color 0.2s, background 0.3s',
        }}
      />
    </div>
    {error && (
      <div style={{ color:T.danger, fontSize:11, marginTop:4, display:'flex', alignItems:'center', gap:4 }}>
        ⚠ {error}
      </div>
    )}
  </div>
);

// ── Main ───────────────────────────────────────────────────────────────────
export default function Register() {
  const [isDark, setIsDark] = useState(() => (localStorage.getItem('delivtrack_theme') ?? 'dark') === 'dark');
  const T = isDark ? DARK : LIGHT;

  const toggleTheme = () => setIsDark(p => {
    localStorage.setItem('delivtrack_theme', p ? 'light' : 'dark');
    return !p;
  });

  useEffect(() => {
    const s = document.createElement('style'); s.textContent = FONTS; document.head.appendChild(s);
    return () => document.head.removeChild(s);
  }, []);

  const [formData, setFormData] = useState({
    prenom:'', nom:'', email:'', password:'', confirm_password:'',
    telephone:'', adresse:'', date_naissance:'',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [success,     setSuccess]     = useState('');
  const [loading,     setLoading]     = useState(false);
  const navigate = useNavigate();

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldErrors(p => ({ ...p, [e.target.name]:'' }));
  };

  const validate = () => {
    const errors = {};
    if (!formData.prenom.trim())  errors.prenom  = 'Prénom requis.';
    if (!formData.nom.trim())     errors.nom     = 'Nom requis.';
    if (!formData.email.trim())   errors.email   = 'Email requis.';
    if (!formData.password || formData.password.length < 8) errors.password = 'Min. 8 caractères.';
    if (!formData.confirm_password) errors.confirm_password = 'Confirmez votre mot de passe.';
    if (formData.password !== formData.confirm_password) errors.confirm_password = 'Les mots de passe ne correspondent pas.';
    if (!formData.adresse.trim()) errors.adresse = 'Adresse requise.';
    if (!/^0[5-7]\d{8}$/.test(formData.telephone.replace(/\s+/g,'')))
      errors.telephone = 'Format invalide : 06XXXXXXXX';
    if (!formData.date_naissance) {
      errors.date_naissance = 'Date de naissance requise.';
    } else {
      const today = new Date(); const bd = new Date(formData.date_naissance);
      let age = today.getFullYear() - bd.getFullYear();
      const m = today.getMonth() - bd.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--;
      if (age < 18) errors.date_naissance = 'Vous devez avoir au moins 18 ans.';
    }
    return errors;
  };

  const handleSubmit = async e => {
    e.preventDefault(); setFieldErrors({}); setSuccess('');
    const errors = validate();
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    const role = 'client';
    const username = genererUsername(formData.prenom, role);
    setLoading(true);
    try {
      await registerUser({ username, first_name:formData.prenom, last_name:formData.nom,
        email:formData.email, password:formData.password, role,
        telephone:formData.telephone, adresse:formData.adresse,
        date_de_naissence:formData.date_naissance });
      setSuccess(`Inscription réussie ! Votre identifiant : ${username}`);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      if (err.response?.data) {
        const map = { first_name:'prenom', last_name:'nom', email:'email', password:'password',
          telephone:'telephone', adresse:'adresse', date_de_naissence:'date_naissance', username:'prenom' };
        const djangoErrors = {};
        Object.entries(err.response.data).forEach(([k,v]) => {
          djangoErrors[map[k] || k] = Array.isArray(v) ? v.join(' ') : v;
        });
        setFieldErrors(djangoErrors);
      } else { setFieldErrors({ prenom:'Erreur serveur. Réessayez.' }); }
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      background:T.bg, fontFamily:"'DM Sans',sans-serif", color:T.text,
      transition:'background 0.3s', padding:'24px 20px',
      backgroundImage:`radial-gradient(ellipse at 80% 20%, ${T.accent}09 0%, transparent 55%),
                       radial-gradient(ellipse at 20% 80%, ${T.teal}09 0%, transparent 55%)`,
    }}>

      {/* ── Theme Toggle ── */}
      <button onClick={toggleTheme} style={{
        position:'fixed', top:20, right:20, zIndex:100,
        display:'flex', alignItems:'center', gap:7, padding:'7px 14px',
        background:isDark ? `${DARK.gold}20` : '#0A0C1410',
        border:`1px solid ${isDark ? `${DARK.gold}55` : '#0A0C1418'}`,
        borderRadius:20, cursor:'pointer', fontSize:12, fontWeight:600,
        color:isDark ? DARK.gold : T.text, transition:'all 0.2s',
        fontFamily:"'DM Sans',sans-serif",
      }}>
        <span style={{ fontSize:15 }}>{isDark ? '☀️' : '🌙'}</span>
        {isDark ? 'Mode clair' : 'Mode sombre'}
      </button>

      <div style={{ width:'100%', maxWidth:520 }}>

        {/* ── Brand ── */}
        <div style={{ textAlign:'center', marginBottom:28 }}>
          {/* Logo identique sidebar admin : gradient accent → gold */}
          <div style={{
            width:60, height:60, borderRadius:16, margin:'0 auto 14px',
            background:`linear-gradient(135deg, ${T.accent}, ${T.gold})`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:28, boxShadow:`0 8px 28px ${T.accent}40`,
          }}>🚚</div>
          <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:23, color:T.text, letterSpacing:'-0.04em' }}>
            DelivTrack
          </div>
          <div style={{ fontSize:11, color:T.muted, marginTop:3, letterSpacing:'0.12em', textTransform:'uppercase', fontFamily:"'DM Mono',monospace" }}>
            Plateforme de livraison
          </div>
        </div>

        {/* ── Card ── */}
        <div style={{
          background:T.card, border:`1px solid ${T.border}`,
          borderRadius:18, padding:'28px 28px 24px',
          boxShadow:`0 24px 64px ${T.shadow}`,
          transition:'background 0.3s, border 0.3s',
          position:'relative', overflow:'hidden',
        }}>
          {/* Accent bar accent → gold (Register = inscription = chaud) */}
          <div style={{
            position:'absolute', top:0, left:0, right:0, height:3,
            background:`linear-gradient(90deg, ${T.accent}, ${T.gold}, ${T.teal})`,
            borderRadius:'18px 18px 0 0',
          }}/>

          <h2 style={{ margin:'0 0 5px', fontSize:19, fontWeight:700, color:T.text, fontFamily:"'Sora',sans-serif", letterSpacing:'-0.02em' }}>
            Créer votre compte ✨
          </h2>
          <p style={{ margin:'0 0 22px', fontSize:13, color:T.muted }}>
            Rejoignez la communauté DelivTrack
          </p>

          {/* Success */}
          {success && (
            <div style={{
              background:T.successSoft, color:T.success, padding:'12px 16px',
              borderRadius:10, marginBottom:18, fontWeight:600, fontSize:13,
              border:`1px solid ${T.success}33`, display:'flex', alignItems:'center', gap:8,
            }}>
              ✅ {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>

            {/* Ligne 1 : Prénom + Nom */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Prénom" name="prenom" icon="👤" placeholder="Votre prénom" value={formData.prenom} onChange={handleChange} error={fieldErrors.prenom} T={T}/>
              <Field label="Nom"    name="nom"    icon="👤" placeholder="Votre nom"    value={formData.nom}    onChange={handleChange} error={fieldErrors.nom}    T={T}/>
            </div>

            {/* Ligne 2 : Email + Téléphone */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Email"     name="email"     type="email" icon="✉️" placeholder="Votre email" value={formData.email}     onChange={handleChange} error={fieldErrors.email}     T={T}/>
              <Field label="Téléphone" name="telephone"              icon="📱" placeholder="06XXXXXXXX" value={formData.telephone} onChange={handleChange} error={fieldErrors.telephone} T={T}/>
            </div>

            {/* Adresse */}
            <Field label="Adresse" name="adresse" icon="🏠" placeholder="Votre adresse" value={formData.adresse} onChange={handleChange} error={fieldErrors.adresse} T={T}/>

            {/* Date naissance */}
            <Field label="Date de naissance" name="date_naissance" type="date" icon="📅" placeholder="Votre date de naissance" value={formData.date_naissance} onChange={handleChange} error={fieldErrors.date_naissance} T={T}/>

            {/* Ligne 3 : Mots de passe */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Mot de passe" name="password" type="password" icon="🔒" placeholder="Min. 8 caractères"   value={formData.password}         onChange={handleChange} error={fieldErrors.password}         T={T}/>
              <Field label="Confirmer"    name="confirm_password" type="password" icon="🔒" placeholder="Répéter" value={formData.confirm_password} onChange={handleChange} error={fieldErrors.confirm_password} T={T}/>
            </div>

            {/* Submit — gradient accent → gold */}
            <button type="submit" disabled={loading} style={{
              width:'100%', padding:13, marginTop:6,
              background:loading ? T.border : `linear-gradient(135deg, ${T.accent}, ${T.gold})`,
              color:'#fff', border:'none', borderRadius:10,
              fontWeight:700, fontSize:14, cursor:loading ? 'default' : 'pointer',
              fontFamily:"'DM Sans',sans-serif",
              boxShadow:loading ? 'none' : `0 4px 18px ${T.accent}45`,
              transition:'all 0.2s', opacity:loading ? 0.7 : 1,
            }}>
              {loading ? 'Inscription...' : "→ S'inscrire"}
            </button>
          </form>

          <div style={{ display:'flex', alignItems:'center', gap:12, margin:'18px 0' }}>
            <div style={{ flex:1, height:1, background:T.border }}/>
            <span style={{ fontSize:11, color:T.muted, fontWeight:600 }}>ou</span>
            <div style={{ flex:1, height:1, background:T.border }}/>
          </div>

          <div style={{ textAlign:'center', fontSize:13, color:T.muted }}>
            Déjà un compte ?{' '}
            <Link to="/login" style={{ color:T.teal, fontWeight:700, textDecoration:'none' }}>
              Se connecter
            </Link>
          </div>
        </div>

        <p style={{ textAlign:'center', fontSize:11, color:T.muted, marginTop:20, fontFamily:"'DM Mono',monospace" }}>
          © {new Date().getFullYear()} DelivTrack — Tous droits réservés
        </p>
      </div>
    </div>
  );
}