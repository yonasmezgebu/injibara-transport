import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, ChevronDown } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../services/api'

const roleColors = {
  transport_manager: '#6366f1',
  fleet_officer: '#0ea5e9',
  driver: '#10b981',
  staff: '#f59e0b',
  student: '#8b5cf6',
  gate_guard: '#ef4444',
  university_admin: '#ec4899',
}

const MSG_ROLES = ['transport_manager', 'fleet_officer']

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [msgOpen, setMsgOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [msgLoading, setMsgLoading] = useState(false)
  const dropdownRef = useRef(null)
  const msgRef = useRef(null)
  const role = user?.role_name
  const color = roleColors[role] || '#3b82f6'
  const canSeeMessages = MSG_ROLES.includes(role)

  // Fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    if (!canSeeMessages) return
    try {
      const res = await api.get('/contact/unread-count')
      setUnreadCount(res.data.count || 0)
    } catch { /* silent */ }
  }, [canSeeMessages])

  // Fetch all messages
  const fetchMessages = async () => {
    if (!canSeeMessages) return
    setMsgLoading(true)
    try {
      const res = await api.get('/contact')
      setMessages(res.data || [])
    } catch { /* silent */ } finally {
      setMsgLoading(false)
    }
  }

  const markRead = async (id) => {
    try {
      await api.patch(`/contact/${id}/read`)
      setMessages(prev => prev.map(m => m.id === id ? { ...m, is_read: 1 } : m))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch { /* silent */ }
  }

  const deleteMessage = async (e, id, isRead) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this message?')) return
    try {
      await api.delete(`/contact/${id}`)
      setMessages(prev => prev.filter(m => m.id !== id))
      if (!isRead) setUnreadCount(prev => Math.max(0, prev - 1))
    } catch { /* silent */ }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/contact/read-all')
      setMessages(prev => prev.map(m => ({ ...m, is_read: 1 })))
      setUnreadCount(0)
    } catch { /* silent */ }
  }

  useEffect(() => {
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000) // poll every 30s
    return () => clearInterval(interval)
  }, [fetchUnreadCount])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
      if (msgRef.current && !msgRef.current.contains(e.target)) {
        setMsgOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    setDropdownOpen(false)
    await logout()
    navigate('/', { replace: true })
  }

  const handleOpenMessages = () => {
    if (!msgOpen) fetchMessages()
    setMsgOpen(!msgOpen)
    setDropdownOpen(false)
  }

  return (
    <nav style={{
      background: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
      padding: '0 1.5rem',
      height: '60px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 1px 20px rgba(0,0,0,0.4)',
    }}>
      {/* Brand */}
      <Link to="/dashboard" style={{
        display: 'flex', alignItems: 'center', gap: '0.6rem',
        textDecoration: 'none',
      }}>
        <span style={{
          width: 28, height: 28, borderRadius: 6,
          background: `linear-gradient(135deg, ${color}, #38bdf8)`,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: '0.85rem', color: '#fff', flexShrink: 0,
        }}>IU</span>
        <span style={{
          fontWeight: '700', fontSize: '1.05rem', color: '#f8fafc',
          letterSpacing: '-0.01em',
        }}>
          Injibara <span style={{ color }}>Transport</span>
        </span>
      </Link>

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>

        {/* Message Bell — only for allowed roles */}
        {canSeeMessages && (
          <div ref={msgRef} style={{ position: 'relative' }}>
            <button
              onClick={handleOpenMessages}
              title="Contact Messages"
              style={{
                position: 'relative',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                padding: '0.35rem 0.65rem',
                cursor: 'pointer',
                color: '#f8fafc',
                fontSize: '1rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}
            >
              <Mail size={16} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: -6, right: -6,
                  background: '#ef4444',
                  color: '#fff',
                  borderRadius: '50%',
                  minWidth: 18, height: 18,
                  fontSize: '0.65rem', fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 3px',
                  boxShadow: '0 0 0 2px #0f172a',
                  animation: 'pulse-badge 1.5s ease-in-out infinite',
                }}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {/* Messages Panel */}
            {msgOpen && (
              <div style={{
                position: 'absolute', top: '46px', right: 0,
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px', width: '360px',
                boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
                zIndex: 300, overflow: 'hidden',
                maxHeight: '480px', display: 'flex', flexDirection: 'column',
              }}>
                {/* Header */}
                <div style={{
                  padding: '0.875rem 1rem',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#f8fafc' }}>
                    Contact Messages {unreadCount > 0 && (
                      <span style={{
                        background: '#ef4444', color: '#fff',
                        borderRadius: '10px', padding: '1px 7px',
                        fontSize: '0.7rem', marginLeft: '6px',
                      }}>{unreadCount} new</span>
                    )}
                  </span>
                  {messages.some(m => !m.is_read) && (
                    <button onClick={markAllRead} style={{
                      background: 'transparent', border: 'none',
                      color: '#6366f1', fontSize: '0.75rem', cursor: 'pointer',
                      fontWeight: 600,
                    }}>Mark all read</button>
                  )}
                </div>

                {/* Message List */}
                <div style={{ overflowY: 'auto', flex: 1 }}>
                  {msgLoading ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                      Loading messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                      No messages yet.
                    </div>
                  ) : (
                    messages.map(msg => (
                      <div
                        key={msg.id}
                        onClick={() => !msg.is_read && markRead(msg.id)}
                        style={{
                          padding: '0.875rem 1rem',
                          borderBottom: '1px solid rgba(255,255,255,0.05)',
                          background: msg.is_read ? 'transparent' : 'rgba(99,102,241,0.07)',
                          cursor: msg.is_read ? 'default' : 'pointer',
                          transition: 'background 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                        onMouseLeave={e => e.currentTarget.style.background = msg.is_read ? 'transparent' : 'rgba(99,102,241,0.07)'}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                          <span style={{
                            fontWeight: msg.is_read ? 500 : 700,
                            fontSize: '0.85rem',
                            color: msg.is_read ? '#94a3b8' : '#f8fafc',
                          }}>
                            {msg.name}
                            {!msg.is_read && (
                              <span style={{
                                display: 'inline-block', width: 6, height: 6,
                                borderRadius: '50%', background: '#6366f1',
                                marginLeft: 6, verticalAlign: 'middle',
                              }} />
                            )}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '0.7rem', color: '#475569', whiteSpace: 'nowrap' }}>
                              {new Date(msg.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <button
                              onClick={(e) => deleteMessage(e, msg.id, msg.is_read)}
                              style={{
                                background: 'transparent', border: 'none', color: '#ef4444',
                                cursor: 'pointer', padding: '0 4px', fontSize: '1.2rem',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                opacity: 0.7, transition: 'opacity 0.2s',
                              }}
                              onMouseEnter={e => e.currentTarget.style.opacity = 1}
                              onMouseLeave={e => e.currentTarget.style.opacity = 0.7}
                              title="Delete message"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6366f1', marginBottom: '4px' }}>
                          <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${msg.email}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} style={{ color: 'inherit', textDecoration: 'none', borderBottom: '1px dashed #6366f1' }}>
                            {msg.email}
                          </a>
                        </div>
                        <div style={{
                          fontSize: '0.8rem', color: '#64748b',
                          overflow: 'hidden', textOverflow: 'ellipsis',
                          display: '-webkit-box', WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}>
                          {msg.message}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User avatar dropdown */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setDropdownOpen(!dropdownOpen); setMsgOpen(false); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '8px',
              padding: '0.35rem 0.75rem',
              cursor: 'pointer',
              color: '#f8fafc',
              fontSize: '0.85rem', fontWeight: '500',
              transition: 'all 0.2s',
            }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: `linear-gradient(135deg, ${color}, #38bdf8)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: '700', color: '#fff', flexShrink: 0,
            }}>
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="nav-link-label" style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.full_name || 'User'}
            </span>
            <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center' }}><ChevronDown size={14} /></span>
          </button>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: '46px', right: 0,
              background: '#1e293b',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '10px', minWidth: '220px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
              zIndex: 200, overflow: 'hidden',
            }}>
              <div style={{
                padding: '0.875rem 1rem',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}>
                <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#f8fafc' }}>
                  {user?.full_name}
                </div>
                <div style={{
                  display: 'inline-block',
                  marginTop: '6px',
                  padding: '0.2rem 0.5rem',
                  background: `${color}22`,
                  border: `1px solid ${color}55`,
                  borderRadius: '12px',
                  fontSize: '0.7rem', fontWeight: '600', color
                }}>
                  {role?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'User'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                  {user?.email}
                </div>
              </div>
              <div style={{ padding: '0.5rem' }}>
                <button
                  onClick={handleLogout}
                  style={{
                    width: '100%', padding: '0.65rem 1rem',
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: '6px',
                    color: '#f87171', cursor: 'pointer',
                    fontSize: '0.875rem', fontWeight: '500',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    transition: 'all 0.2s',
                  }}
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .nav-link-label { display: none; }
        }
        @keyframes pulse-badge {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
      `}</style>
    </nav>
  )
}

export default Navbar