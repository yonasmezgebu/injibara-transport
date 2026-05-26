import React, { useState, useEffect } from 'react'
import api from '../../services/api'

const LocationHistoryModal = ({ tripId, onClose }) => {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get(`/trips/${tripId}/locations`)
        setHistory(response.data)
      } catch (error) {
        console.error('Failed to fetch location history:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchHistory()
  }, [tripId])

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '12px', padding: '2rem',
        width: '90%', maxWidth: '500px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        maxHeight: '80vh', overflowY: 'auto'
      }}>
        <h2 style={{ marginTop: 0 }}>Location History</h2>
        
        {loading ? (
          <div>Loading history...</div>
        ) : history.length === 0 ? (
          <p className="text-muted">No location history recorded for this trip yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
            {history.map((log) => (
              <div key={log.history_id} style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', borderLeft: '4px solid #3b82f6' }}>
                <div style={{ fontWeight: 'bold' }}>{log.checkpoint}</div>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
                  {new Date(log.recorded_at).toLocaleString()} • Logged by {log.recorded_by_name}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

export default LocationHistoryModal
