import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";

// ── Design Tokens (identiques aux dashboards admin & client) ───────────────
const DARK = {
  bg:'#0A0C14', surface:'#10131F', card:'#151929', border:'#1E2436',
  accent:'#E8472A', teal:'#00D4AA', gold:'#F5A623', info:'#4A90D9',
  text:'#F0F2FF', muted:'#6B7194',
  success:'#2ECC71', danger:'#E74C3C',
  shadow:'rgba(0,0,0,0.5)',
};
const LIGHT = {
  bg:'#F0F4FF', surface:'#FFFFFF', card:'#FFFFFF', border:'#E2E8F4',
  accent:'#E8472A', teal:'#00A88A', gold:'#D4880A', info:'#2563EB',
  text:'#0F172A', muted:'#94A3B8',
  success:'#16A34A', danger:'#DC2626',
  shadow:'rgba(15,23,42,0.10)',
};

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@500&display=swap');*,*::before,*::after{box-sizing:border-box}`;

const Field = ({ label, name, type='text', placeholder, value, onChange, error, icon, right, T }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 7 }}>
      <label style={{ fontSize:11, fontWeight:700, color:T.muted, letterSpacing:'0.08em', textTransform:'uppercase', fontFamily:"'DM Sans',sans-serif" }}>
        {label}
      </label>
      {right}
    </div>
    <div style={{ position:'relative' }}>
      <span style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', fontSize:15, pointerEvents:'none' }}>{icon}</span>
      <input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
        style={{
          width:'100%', padding:'12px 14px 12px 44px',
          background:T.surface, border:`1.5px solid ${error ? T.danger : T.border}`,
          borderRadius:10, fontSize:13, color:T.text, outline:'none',
          boxSizing:'border-box', fontFamily:"'DM Sans',sans-serif",
          transition:'border-color 0.2s, background 0.3s',
        }}
      />
    </div>
    {error?.trim() && (
      <div style={{ color:T.danger, fontSize:11, marginTop:5, display:'flex', alignItems:'center', gap:4 }}>
        ⚠ {error}
      </div>
    )}
  </div>
);

export default function Login() {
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

  const [formData,    setFormData]    = useState({ username:'', password:'' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading,     setLoading]     = useState(false);
  const navigate = useNavigate();

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldErrors(p => ({ ...p, [e.target.name]:'' }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errors = {};
    if (!formData.username.trim()) errors.username = 'Username requis.';
    if (!formData.password)        errors.password = 'Mot de passe requis.';
    if (Object.keys(errors).length) { setFieldErrors(errors); return; }
    setLoading(true);
    try {
      const { data } = await loginUser({ username: formData.username.trim(), password: formData.password });
      ['access_token','refresh_token','user_id','username','role','prenom','nom','email'].forEach(k => {
        const map = { access_token:'access', refresh_token:'refresh', user_id:'id' };
        localStorage.setItem(k, data[map[k] || k]);
      });
      const role = data.role;
      if (role === 'admin') navigate('/dashboard');
      else if (role === 'livreur') navigate('/livreur-home');
      else navigate('/client-shop');
    } catch (err) {
      if (err.response?.status === 401) setFieldErrors({ username:' ', password:'Username ou mot de passe incorrect.' });
      else setFieldErrors({ username: err.response?.data?.error || 'Erreur serveur. Réessayez.' });
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      background:T.bg, fontFamily:"'DM Sans',sans-serif", color:T.text,
      transition:'background 0.3s',
      backgroundImage:`radial-gradient(ellipse at 15% 50%, ${T.teal}09 0%, transparent 55%),
                       radial-gradient(ellipse at 85% 20%, ${T.accent}09 0%, transparent 55%)`,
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

      <div style={{ width:'100%', maxWidth:440, padding:'0 20px' }}>

        {/* ── Brand ── */}
        <div style={{ textAlign:'center', marginBottom:36 }}>
          {/* Logo identique sidebar admin : gradient accent → gold */}
          <div style={{
            width:68, height:68, borderRadius:18, margin:'0 auto 16px',
            background:`linear-gradient(135deg, ${T.accent}, ${T.gold})`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:32, boxShadow:`0 8px 28px ${T.accent}40`,
          }}>🚚</div>
          <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:26, color:T.text, letterSpacing:'-0.04em' }}>
            DelivTrack
          </div>
          <div style={{ fontSize:11, color:T.muted, marginTop:4, letterSpacing:'0.12em', textTransform:'uppercase', fontFamily:"'DM Mono',monospace" }}>
            Plateforme de livraison
          </div>
        </div>

        {/* ── Card ── */}
        <div style={{
          background:T.card, border:`1px solid ${T.border}`,
          borderRadius:18, padding:'32px 30px',
          boxShadow:`0 24px 64px ${T.shadow}`,
          transition:'background 0.3s, border 0.3s',
          position:'relative', overflow:'hidden',
        }}>
          {/* Accent bar teal → accent → gold — identique aux stat cards du dashboard */}
          <div style={{
            position:'absolute', top:0, left:0, right:0, height:3,
            background:`linear-gradient(90deg, ${T.teal}, ${T.accent}, ${T.gold})`,
            borderRadius:'18px 18px 0 0',
          }}/>

          <h2 style={{ margin:'0 0 6px', fontSize:21, fontWeight:700, color:T.text, fontFamily:"'Sora',sans-serif", letterSpacing:'-0.02em' }}>
            Bon retour 👋
          </h2>
          <p style={{ margin:'0 0 26px', fontSize:13, color:T.muted }}>
            Connectez-vous pour accéder à votre espace.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <Field label="Nom d'utilisateur" name="username" icon="👤"
              placeholder="Nom d'utilisateur"
              value={formData.username} onChange={handleChange}
              error={fieldErrors.username} T={T}
            />
            <Field label="Mot de passe" name="password" type="password" icon="🔒"
              placeholder="••••••••"
              value={formData.password} onChange={handleChange}
              error={fieldErrors.password} T={T}
              right={
                <Link to="/forgot-password" style={{ fontSize:11, color:T.teal, fontWeight:700, textDecoration:'none' }}>
                  Mot de passe oublié ?
                </Link>
              }
            />
            <button type="submit" disabled={loading} style={{
              width:'100%', padding:13, marginTop:4,
              background:loading ? T.border : `linear-gradient(135deg, ${T.accent}, ${T.gold})`,
              color:'#fff', border:'none', borderRadius:10,
              fontWeight:700, fontSize:14, cursor:loading ? 'default' : 'pointer',
              fontFamily:"'DM Sans',sans-serif",
              boxShadow:loading ? 'none' : `0 4px 18px ${T.accent}45`,
              transition:'all 0.2s', opacity:loading ? 0.7 : 1,
            }}>
              {loading ? 'Connexion...' : '→ Se connecter'}
            </button>
          </form>

          <div style={{ display:'flex', alignItems:'center', gap:12, margin:'22px 0' }}>
            <div style={{ flex:1, height:1, background:T.border }}/>
            <span style={{ fontSize:11, color:T.muted, fontWeight:600 }}>ou</span>
            <div style={{ flex:1, height:1, background:T.border }}/>
          </div>

          <div style={{ textAlign:'center', fontSize:13, color:T.muted }}>
            Nouveau sur DelivTrack ?{' '}
            <Link to="/register" style={{ color:T.teal, fontWeight:700, textDecoration:'none' }}>
              Créer un compte
            </Link>
          </div>
        </div>

        <p style={{ textAlign:'center', fontSize:11, color:T.muted, marginTop:24, fontFamily:"'DM Mono',monospace" }}>
          © {new Date().getFullYear()} DelivTrack — Tous droits réservés
        </p>
      </div>
    </div>
  );
}