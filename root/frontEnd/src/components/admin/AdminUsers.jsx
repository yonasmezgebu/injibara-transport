import React, { useState, useEffect } from 'react'
import { Users, X, Plus, RefreshCw, User, MailCheck, Mail, AlertTriangle, XCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import api from '../../services/api'
import LoadingSpinner from '../common/LoadingSpinner'
import styles from '../../styles/AdminDashboard.module.css'

const AdminUsers = () => {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    role_id: '',
    password: ''
  })
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [registerSuccess, setRegisterSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)

  const fetchUsersAndRoles = async () => {
    try {
      setLoading(true)
      const [usersRes, rolesRes] = await Promise.all([
        api.get('/users'),
        api.get('/users/roles').catch(() => ({ data: [] }))
      ])
      setUsers(usersRes.data)
      setRoles(rolesRes.data)
      setError(null)
    } catch (err) {
      setError('Failed to fetch data')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsersAndRoles()
  }, [])

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to deactivate this user?')) {
      try {
        await api.delete(`/users/${userId}`)
        fetchUsersAndRoles()
      } catch (err) {
        alert('Failed to deactivate user')
      }
    }
  }

  const handleActivateUser = async (user) => {
    if (window.confirm('Are you sure you want to activate this user?')) {
      try {
        await api.put(`/users/${user.user_id}`, {
          full_name: user.full_name,
          phone: user.phone,
          role_id: user.role_id,
          is_active: 1
        })
        fetchUsersAndRoles()
      } catch (err) {
        alert('Failed to activate user')
      }
    }
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const clearFieldError = (field) => {
    setFieldErrors(prev => ({ ...prev, [field]: '' }))
  }

  // Client-side validation before submit
  const validateForm = () => {
    const errors = {}
    if (!formData.full_name.trim())
      errors.full_name = 'Full Name is required'
    if (!formData.email.trim()) {
      errors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email address'
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required'
    }
    if (!formData.role_id)
      errors.role_id = 'Please select a role'
    if (!formData.password) {
      errors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)
    setRegisterSuccess('')

    // Stop if client-side validation fails
    if (!validateForm()) return

    setSubmitting(true)
    try {
      const savedEmail = formData.email
      await api.post('/users', formData)
      setShowRegisterForm(false)
      setFormData({ full_name: '', email: '', phone: '', role_id: '', password: '' })
      setFieldErrors({})
      setRegisterSuccess(`User registered successfully! A welcome email with login credentials has been sent to ${savedEmail}.`)
      fetchUsersAndRoles()
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to register user')
    } finally {
      setSubmitting(false)
    }
  }

  // All roles available for registration
  const registrationRoles = Array.isArray(roles) ? roles : []

  if (loading && users.length === 0) return <LoadingSpinner />

  const inputCss = (field) => ({
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    border: fieldErrors[field] ? '2px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
    background: fieldErrors[field] ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.05)',
    color: '#f8fafc',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
  })

  return (
    <div className={styles.adminContainer}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Users size={22} /> User Management</h2>
            <p>Manage all system users and their roles</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className={styles.btnPrimary} onClick={() => { setShowRegisterForm(!showRegisterForm); setFieldErrors({}); setFormError(null) }} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              {showRegisterForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Register New User</>}
            </button>
            <button className={styles.btnOutline} onClick={fetchUsersAndRoles} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>

        {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}
        {registerSuccess && (
          <div className={`${styles.alert} ${styles.alertSuccess}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            <span>{registerSuccess}</span>
          </div>
        )}

        {showRegisterForm && (
          <div style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)', marginBottom: '2rem', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '16px', padding: '2rem' }}>
            {/* Form Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 44, height: 44, borderRadius: '12px', background: 'linear-gradient(135deg, #6366f1, #38bdf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}><User size={22} /></div>
              <div>
                <h3 style={{ margin: 0, color: '#f8fafc', fontSize: '1.1rem', fontWeight: 700 }}>Register New User</h3>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><MailCheck size={14} /> A welcome email with credentials is sent automatically after registration</p>
              </div>
            </div>

            {/* Server-side error */}
            {formError && (
              <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '10px', padding: '1rem', marginBottom: '1.5rem', color: '#fca5a5', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <XCircle size={18} style={{ flexShrink: 0 }} /> <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} noValidate>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>

                {/* Full Name */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                    Full Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={(e) => { handleInputChange(e); clearFieldError('full_name') }}
                    placeholder="e.g. Abebe Kebede"
                    style={inputCss('full_name')}
                  />
                  {fieldErrors.full_name && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><AlertTriangle size={13} /> {fieldErrors.full_name}</p>}
                </div>

                {/* Email */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                    Email <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={(e) => { handleInputChange(e); clearFieldError('email') }}
                    placeholder="e.g. abebe@injibara.edu.et"
                    style={inputCss('email')}
                  />
                  {fieldErrors.email && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><AlertTriangle size={13} /> {fieldErrors.email}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                    Phone <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={(e) => { handleInputChange(e); clearFieldError('phone') }}
                    placeholder="e.g. +251911223344"
                    style={inputCss('phone')}
                  />
                  {fieldErrors.phone && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><AlertTriangle size={13} /> {fieldErrors.phone}</p>}
                </div>

                {/* Role */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                    Role <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    name="role_id"
                    value={formData.role_id}
                    onChange={(e) => { handleInputChange(e); clearFieldError('role_id') }}
                    style={{ ...inputCss('role_id'), background: fieldErrors.role_id ? 'rgba(239,68,68,0.08)' : '#1e293b', color: formData.role_id ? '#f8fafc' : '#64748b' }}
                  >
                    <option value="">— Select a role —</option>
                    {registrationRoles.map(role => (
                      <option key={role.role_id} value={role.role_id} style={{ background: '#1e293b', color: '#f8fafc' }}>
                        {role.role_name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.role_id && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><AlertTriangle size={13} /> {fieldErrors.role_id}</p>}
                </div>

                {/* Password */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                    Initial Password <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={(e) => { handleInputChange(e); clearFieldError('password') }}
                      placeholder="Min. 6 characters"
                      style={{ ...inputCss('password'), paddingRight: '3rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', display: 'inline-flex', alignItems: 'center', padding: 0, lineHeight: 1 }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {fieldErrors.password && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><AlertTriangle size={13} /> {fieldErrors.password}</p>}
                  <p style={{ color: '#475569', fontSize: '0.75rem', marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Mail size={13} /> This password will be sent to the user's email automatically.</p>
                </div>

              </div>

              {/* Info Banner */}
              <div style={{ background: 'rgba(56,189,248,0.07)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '10px', padding: '0.85rem 1.1rem', marginTop: '1.5rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <MailCheck size={20} color="#38bdf8" style={{ flexShrink: 0, marginTop: '2px' }} />
                <p style={{ margin: 0, color: '#7dd3fc', fontSize: '0.85rem', lineHeight: 1.6 }}>
                  After clicking <strong>"Register & Send Email"</strong>, the user will <strong>immediately receive an email</strong> with their <strong>email, password, role, and login link</strong>. Please make sure the email address is correct before submitting.
                </p>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  onClick={() => { setShowRegisterForm(false); setFieldErrors({}); setFormError(null) }}
                  style={{ padding: '0.75rem 1.5rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '0.75rem 2rem', borderRadius: '10px', border: 'none', background: submitting ? '#334155' : 'linear-gradient(135deg, #6366f1, #38bdf8)', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'opacity 0.2s' }}
                >
                  {submitting ? <><Loader2 size={16} /> Sending...</> : <><CheckCircle2 size={16} /> Register & Send Email</>}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className={styles.tableContainer}>
          <table className={styles.modernTable}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.user_id}>
                  <td><strong>{user.full_name}</strong></td>
                  <td>{user.email}</td>
                  <td>{user.phone || 'N/A'}</td>
                  <td>
                    <span className={`${styles.badge} ${styles.badgeInfo}`}>
                      {user.role_name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                    </span>
                  </td>
                  <td>
                    {user.is_active ? (
                      <span className={`${styles.badge} ${styles.badgeSuccess}`}>Active</span>
                    ) : (
                      <span className={`${styles.badge} ${styles.badgeDanger}`}>Inactive</span>
                    )}
                  </td>
                  <td>
                    {user.is_active ? (
                      <button className={styles.btnDanger} onClick={() => handleDeleteUser(user.user_id)}>
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className={styles.btnPrimary}
                        style={{ backgroundColor: '#10b981', borderColor: '#10b981' }}
                        onClick={() => handleActivateUser(user)}
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && !loading && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminUsers
