import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';

const DARK = {
  bg:'#0A0C14', surface:'#10131F', card:'#151929', border:'#1E2436',
  text:'#F0F2FF', textSub:'#B0B8D4', muted:'#6B7194',
  teal:'#00D4AA', tealSoft:'#00D4AA15',
  purple:'#6366F1', purpleSoft:'#6366F115',
  danger:'#E74C3C', dangerSoft:'#E74C3C15',
  gold:'#F5A623',
  shadow:'rgba(0,0,0,0.4)',
};
const LIGHT = {
  bg:'#F0F4FF', surface:'#FFFFFF', card:'#FFFFFF', border:'#E2E8F4',
  text:'#0F172A', textSub:'#334155', muted:'#94A3B8',
  teal:'#00A88A', tealSoft:'#00A88A12',
  purple:'#6366F1', purpleSoft:'#6366F112',
  danger:'#DC2626', dangerSoft:'#DC262612',
  gold:'#D4880A',
  shadow:'rgba(15,23,42,0.08)',
};

function Chat({ isOpen, onClose, isDark = true }) {
  const T = isDark ? DARK : LIGHT;

  const [contacts, setContacts]         = useState([]);
  const [contactActif, setContactActif] = useState(null);
  const [messages, setMessages]         = useState([]);
  const [newMessage, setNewMessage]     = useState('');
  const [nonLus, setNonLus]             = useState(0);
  const [loading, setLoading]           = useState(false);
  const messagesEndRef                  = useRef(null);
  const intervalRef                     = useRef(null);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/chat/contacts/');
      setContacts(res.data);
    } catch (err) {
      console.error('Erreur contacts:', err);
    }
  };

  const fetchNonLus = async () => {
    try {
      const res = await api.get('/chat/non-lus/');
      setNonLus(res.data.non_lus);
    } catch {}
  };

  const fetchMessages = async (contactId) => {
    try {
      const res = await api.get(`/chat/${contactId}/`);
      setMessages(res.data);
      fetchContacts();
    } catch (err) {
      console.error('Erreur messages:', err);
    }
  };

  const handleEnvoyer = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !contactActif) return;
    try {
      await api.post(`/chat/${contactActif.id}/`, { contenu: newMessage.trim() });
      setNewMessage('');
      fetchMessages(contactActif.id);
    } catch {
      alert('Erreur envoi message.');
    }
  };

  const handleSelectContact = (contact) => {
    setContactActif(contact);
    setLoading(true);
    fetchMessages(contact.id).finally(() => setLoading(false));
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      fetchContacts();
      fetchNonLus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && contactActif) {
      intervalRef.current = setInterval(() => {
        fetchMessages(contactActif.id);
      }, 3000);
    }
    return () => clearInterval(intervalRef.current);
  }, [isOpen, contactActif]);

  useEffect(() => {
    const interval = setInterval(fetchNonLus, 5000);
    return () => clearInterval(interval);
  }, []);

  const roleColor = (role) => {
    if (role === 'admin')   return '#6366F1';
    if (role === 'livreur') return '#F5A623';
    return T.teal;
  };

  const roleLabel = (role) => {
    if (role === 'admin')   return 'Admin';
    if (role === 'livreur') return 'Livreur';
    return 'Client';
  };

  const TickIcon = ({ lu }) => (
    <svg width="16" height="11" viewBox="0 0 16 11" style={{ marginLeft: 4, verticalAlign: 'middle' }}>
      <polyline
        points="1,5 4,8 9,1"
        fill="none"
        stroke={lu ? '#53bdeb' : 'rgba(255,255,255,0.6)'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {lu && (
        <polyline
          points="5,5 8,8 13,1"
          fill="none"
          stroke="#53bdeb"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', bottom: 90, right: 24, zIndex: 2000 }}>
      <div style={{
        width: 720, height: 520,
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 16,
        boxShadow: `0 8px 40px ${T.shadow}`,
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        transition: 'background 0.3s, border 0.3s',
      }}>

        {/* ── Header ── */}
        <div style={{
          background: T.purple,
          padding: '14px 20px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>💬</span>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Messages</span>
            {nonLus > 0 && (
              <span style={{
                background: T.danger, color: '#fff',
                borderRadius: 20, padding: '2px 8px',
                fontSize: 12, fontWeight: 700,
              }}>{nonLus}</span>
            )}
          </div>
          {/* Indicateur live */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 20, padding: '4px 10px',
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: T.teal }} />
              <span style={{ color: T.teal, fontSize: 9, fontWeight: 700 }}>EN DIRECT</span>
            </div>
            <button style={{
              background: 'none', border: 'none',
              color: '#fff', fontSize: 18, cursor: 'pointer', fontWeight: 700,
            }} onClick={onClose}>✕</button>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

          {/* ── Liste contacts ── */}
          <div style={{
            width: 230,
            borderRight: `1px solid ${T.border}`,
            display: 'flex', flexDirection: 'column',
            overflowY: 'auto',
            background: T.surface,
            transition: 'background 0.3s, border 0.3s',
          }}>
            <div style={{
              padding: '12px 16px',
              fontSize: 11, fontWeight: 700,
              color: T.muted,
              textTransform: 'uppercase', letterSpacing: '0.08em',
              borderBottom: `1px solid ${T.border}`,
            }}>
              Conversations
            </div>

            {contacts.length === 0
              ? <p style={{ textAlign: 'center', color: T.muted, fontSize: 13, padding: 20 }}>
                  Aucune conversation disponible
                </p>
              : contacts.map(c => (
                <div key={c.id}
                  onClick={() => handleSelectContact(c)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 14px', cursor: 'pointer',
                    borderBottom: `1px solid ${T.border}`,
                    background: contactActif?.id === c.id
                      ? `${T.purple}18`
                      : 'transparent',
                    borderLeft: contactActif?.id === c.id
                      ? `3px solid ${T.purple}`
                      : '3px solid transparent',
                    transition: 'background 0.15s',
                  }}
                >
                  {/* Avatar */}
                  <div style={{
                    width: 40, height: 40, borderRadius: '50%',
                    background: `${roleColor(c.role)}22`,
                    border: `1.5px solid ${roleColor(c.role)}55`,
                    color: roleColor(c.role),
                    fontWeight: 700, fontSize: 15,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {c.nom.charAt(0).toUpperCase()}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 600, fontSize: 13, color: T.text,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{c.nom}</div>
                    <div style={{
                      fontSize: 11, fontWeight: 600,
                      color: roleColor(c.role),
                    }}>{roleLabel(c.role)}</div>
                    {c.dernier_msg && (
                      <div style={{
                        fontSize: 11, color: T.muted,
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        marginTop: 2,
                      }}>{c.dernier_msg}</div>
                    )}
                  </div>

                  {c.non_lus > 0
                    ? <span style={{
                        background: T.danger, color: '#fff',
                        borderRadius: 20, padding: '2px 7px',
                        fontSize: 11, fontWeight: 700, flexShrink: 0,
                      }}>{c.non_lus}</span>
                    : <span style={{ color: T.muted, fontSize: 16 }}>›</span>
                  }
                </div>
              ))
            }
          </div>

          {/* ── Zone messages ── */}
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden',
            background: T.bg, transition: 'background 0.3s',
          }}>
            {!contactActif ? (
              <div style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                color: T.muted, fontSize: 14,
              }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
                <p>Sélectionnez une conversation</p>
              </div>
            ) : (
              <>
                {/* Header conversation */}
                <div style={{
                  padding: '12px 18px',
                  borderBottom: `1px solid ${T.border}`,
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: T.surface,
                  boxShadow: `0 1px 4px ${T.shadow}`,
                  transition: 'background 0.3s',
                }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: '50%',
                    background: `${roleColor(contactActif.role)}22`,
                    border: `1.5px solid ${roleColor(contactActif.role)}55`,
                    color: roleColor(contactActif.role),
                    fontWeight: 700, fontSize: 14,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {contactActif.nom.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: T.text }}>
                      {contactActif.nom}
                    </div>
                    <div style={{
                      fontSize: 11, color: roleColor(contactActif.role), fontWeight: 600,
                    }}>
                      {roleLabel(contactActif.role)}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div style={{
                  flex: 1, overflowY: 'auto',
                  padding: '16px 20px',
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  {loading ? (
                    <p style={{ textAlign: 'center', color: T.muted, fontSize: 13, padding: 20 }}>
                      Chargement...
                    </p>
                  ) : messages.length === 0 ? (
                    <div style={{
                      flex: 1, display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center',
                      color: T.muted, fontSize: 14,
                    }}>
                      <div style={{ fontSize: 32, marginBottom: 8 }}>👋</div>
                      <p>Commencez la conversation !</p>
                    </div>
                  ) : (
                    messages.map(msg => {
                      const isMoi = msg.type_message === 'envoye';
                      return (
                        <div key={msg.id} style={{
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: 8,
                          justifyContent: isMoi ? 'flex-end' : 'flex-start',
                        }}>
                          {/* Avatar contact si message reçu */}
                          {!isMoi && (
                            <div style={{
                              width: 28, height: 28, borderRadius: '50%',
                              background: `${roleColor(contactActif.role)}22`,
                              border: `1px solid ${roleColor(contactActif.role)}44`,
                              color: roleColor(contactActif.role),
                              fontWeight: 700, fontSize: 11,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginBottom: 4,
                            }}>
                              {contactActif.nom.charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div style={{
                            maxWidth: '68%',
                            padding: '8px 14px',
                            borderRadius: isMoi ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                            background: isMoi ? T.purple : T.card,
                            border: isMoi ? 'none' : `1px solid ${T.border}`,
                            boxShadow: `0 2px 6px ${T.shadow}`,
                            display: 'flex', flexDirection: 'column',
                            alignItems: isMoi ? 'flex-end' : 'flex-start',
                          }}>
                            {/* Nom */}
                            <div style={{
                              fontSize: 10, fontWeight: 700, marginBottom: 4,
                              color: isMoi
                                ? 'rgba(255,255,255,0.75)'
                                : roleColor(contactActif.role),
                            }}>
                              {isMoi ? 'Vous' : msg.expediteur_nom}
                            </div>

                            {/* Contenu */}
                            <div style={{
                              fontSize: 14, lineHeight: 1.5,
                              color: isMoi ? '#fff' : T.text,
                            }}>
                              {msg.contenu}
                            </div>

                            {/* Heure + tick */}
                            <div style={{
                              fontSize: 10, marginTop: 4,
                              color: isMoi ? 'rgba(255,255,255,0.6)' : T.muted,
                              display: 'flex', alignItems: 'center', gap: 2,
                            }}>
                              {new Date(msg.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit', minute: '2-digit',
                              })}
                              {isMoi && <TickIcon lu={msg.lu} />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input message */}
                <form
                  onSubmit={handleEnvoyer}
                  style={{
                    padding: '12px 16px',
                    borderTop: `1px solid ${T.border}`,
                    display: 'flex', gap: 8,
                    background: T.surface,
                    transition: 'background 0.3s',
                  }}
                >
                  <div style={{
                    flex: 1,
                    background: T.card,
                    border: `1.5px solid ${T.border}`,
                    borderRadius: 24,
                    display: 'flex', alignItems: 'center',
                    padding: '0 16px',
                    transition: 'background 0.3s, border 0.3s',
                  }}>
                    <input
                      type="text"
                      placeholder={`Message à ${contactActif.nom}...`}
                      value={newMessage}
                      onChange={e => setNewMessage(e.target.value)}
                      style={{
                        flex: 1, border: 'none', outline: 'none',
                        background: 'transparent',
                        fontSize: 14, color: T.text,
                        padding: '10px 0',
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    style={{
                      width: 44, height: 44,
                      background: newMessage.trim() ? T.purple : `${T.purple}44`,
                      color: '#fff', border: 'none',
                      borderRadius: '50%',
                      fontWeight: 700, fontSize: 16,
                      cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'background 0.2s',
                      flexShrink: 0,
                    }}
                  >
                    ➤
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Chat;