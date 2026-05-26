import React, { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../common/LoadingSpinner'
import styles from '../../styles/AdminDashboard.module.css'

const AdminAuditLog = () => {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const res = await api.get('/audit-logs')
      setLogs(res.data)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Failed to fetch audit logs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  if (loading && logs.length === 0) return <LoadingSpinner />

  return (
    <div className={styles.adminContainer}>
      <div className={styles.cardHeader} style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>📜 System Audit Logs</h2>
          <p style={{ color: '#94a3b8', margin: 0, marginTop: '0.2rem' }}>Track and review system activities and changes</p>
        </div>
        <button 
          onClick={fetchLogs} 
          disabled={loading}
          className={styles.btnOutline}
        >
          {loading ? '↻ Loading...' : '↻ Refresh Logs'}
        </button>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.tableContainer}>
          <table className={styles.modernTable}>
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity Type</th>
                <th>Entity ID</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.log_id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.created_at).toLocaleString()}</td>
                  <td>
                    {log.user_name ? (
                      <div>
                        <strong>{log.user_name}</strong>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{log.user_email}</div>
                      </div>
                    ) : (
                      <span style={{ color: '#64748b', fontStyle: 'italic' }}>System</span>
                    )}
                  </td>
                  <td>
                    <span className={styles.badge} style={{ 
                      background: log.action.includes('delete') || log.action.includes('reject') ? 'rgba(239,68,68,0.1)' : 
                                  log.action.includes('create') || log.action.includes('approve') ? 'rgba(16,185,129,0.1)' : 
                                  'rgba(56,189,248,0.1)',
                      color: log.action.includes('delete') || log.action.includes('reject') ? '#f87171' : 
                             log.action.includes('create') || log.action.includes('approve') ? '#34d399' : 
                             '#38bdf8'
                    }}>
                      {log.action}
                    </span>
                  </td>
                  <td>{log.entity_type || 'N/A'}</td>
                  <td>{log.entity_id || 'N/A'}</td>
                  <td style={{ color: '#64748b' }}>{log.ip_address || 'Unknown'}</td>
                </tr>
              ))}
              {logs.length === 0 && !loading && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                    No audit logs found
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

export default AdminAuditLog
