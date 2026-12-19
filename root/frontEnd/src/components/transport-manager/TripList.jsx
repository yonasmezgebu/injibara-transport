import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import api from '../../services/api'
import LocationHistoryModal from '../common/LocationHistoryModal'

const CancelTripModal = ({ tripId, onClose, onConfirm }) => {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (reason.trim().length < 10) {
      setError('Please provide a reason of at least 10 characters.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      await api.delete(`/trips/${tripId}`, { data: { reason: reason.trim() } })
      onConfirm()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to cancel trip')
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '12px', padding: '2rem',
        width: '90%', maxWidth: '500px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <h2 style={{ marginTop: 0, color: '#ef4444' }}>Cancel Trip</h2>
        <p style={{ color: '#475569', marginBottom: '1.5rem' }}>
          Please provide a reason for cancelling this trip. This will be logged for auditing purposes.
        </p>

        {error && <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group full-width">
            <label className="form-label">Cancellation Reason *</label>
            <textarea
              className="form-textarea"
              rows="4"
              value={reason}
              onChange={(e) => { setReason(e.target.value); setError(''); }}
              placeholder="Enter reason here (minimum 10 characters)..."
              required
            />
            <div style={{ 
              display: 'flex', justifyContent: 'flex-end', 
              fontSize: '0.8rem', marginTop: '0.25rem',
              color: reason.trim().length >= 10 ? '#10b981' : '#f59e0b'
            }}>
              {reason.trim().length} / 10 minimum characters
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Keep Trip
            </button>
            <button 
              type="submit" 
              className="btn btn-danger" 
              disabled={submitting || reason.trim().length < 10}
            >
              {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const TripList = () => {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date: '', status: '' })
  const [cancellingTripId, setCancellingTripId] = useState(null)
  const [viewHistoryTripId, setViewHistoryTripId] = useState(null)

  useEffect(() => {
    fetchTrips()
  }, [filter])

  useEffect(() => {
    // Real-time location & trip updates via SSE (opened once)
    const url = api.defaults.baseURL + '/trips/live-updates';
    const eventSource = new EventSource(url);
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'location_update') {
          setTrips(prevTrips => prevTrips.map(trip =>
            trip.trip_id === data.trip_id ? { ...trip, current_location: data.current_location } : trip
          ));
        }
        if (data.type === 'trip_update' && data.trip) {
          setTrips(prevTrips => prevTrips.map(trip =>
            trip.trip_id === data.trip.trip_id ? { ...trip, ...data.trip } : trip
          ));
        }
      } catch (err) {
        console.error('SSE parsing error', err);
      }
    };

    return () => eventSource.close();
  }, [])

  const fetchTrips = async () => {
    try {
      const params = new URLSearchParams()
      if (filter.date) params.append('date', filter.date)
      if (filter.status) params.append('status', filter.status)
      
      const response = await api.get(`/trips?${params}`)
      setTrips(response.data)
    } catch (error) {
      console.error('Failed to fetch trips:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusClass = (status) => {
    const classes = {
      scheduled: 'badge-info',
      in_progress: 'badge-warning',
      completed: 'badge-success',
      cancelled: 'badge-danger',
      delayed: 'badge-warning'
    }
    return classes[status] || 'badge-info'
  }

  const handleCancelConfirm = () => {
    setCancellingTripId(null)
    fetchTrips()
  }

  if (loading) return <div className="loading-spinner">Loading trips...</div>

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>Trips Management</h2>
          <Link to="/trips/new" className="btn btn-primary">+ Create New Trip</Link>
        </div>
        
        <div className="filters">
          <input
            type="date"
            value={filter.date}
            onChange={(e) => setFilter({ ...filter, date: e.target.value })}
            className="form-input"
            placeholder="Filter by date"
          />
          <select
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            className="form-select"
          >
            <option value="">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="delayed">Delayed</option>
          </select>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Route</th>
              <th>Driver</th>
              <th>Vehicle</th>
              <th>Status</th>
              <th>Location</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((trip) => (
              <tr key={trip.trip_id}>
                <td>{trip.trip_date ? String(trip.trip_date).split('T')[0] : '—'}</td>
                <td>{trip.trip_time}</td>
                <td>{trip.route}</td>
                <td>{trip.driver_name || 'Not assigned'}</td>
                <td>{trip.registration_number || 'Not assigned'}</td>
                <td>
                  <span className={`badge ${getStatusClass(trip.status)}`}>
                    {trip.status}
                  </span>
                </td>
                <td>
                  {trip.current_location ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                      <span className="badge badge-info">{trip.current_location}</span>
                      <button 
                        className="btn btn-sm btn-outline" 
                        style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem' }}
                        onClick={() => setViewHistoryTripId(trip.trip_id)}
                      >
                        History
                      </button>
                    </div>
                  ) : (
                    <span className="text-muted">-</span>
                  )}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {(trip.status === 'scheduled' || trip.status === 'delayed') && (
                      <Link
                        to={`/trips/${trip.trip_id}/edit`}
                        className="btn btn-sm btn-outline"
                        style={{ padding: '3px 10px', fontSize: '0.78rem', color: '#3b82f6', borderColor: '#3b82f6', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Edit this trip"
                      >
                        <Pencil size={13} /> Edit
                      </Link>
                    )}
                    {trip.status === 'scheduled' && (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => setCancellingTripId(trip.trip_id)}
                        style={{ padding: '3px 10px', fontSize: '0.78rem' }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {trips.length === 0 && (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center' }}>No trips found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {cancellingTripId && (
        <CancelTripModal
          tripId={cancellingTripId}
          onClose={() => setCancellingTripId(null)}
          onConfirm={handleCancelConfirm}
        />
      )}

      {viewHistoryTripId && (
        <LocationHistoryModal 
          tripId={viewHistoryTripId} 
          onClose={() => setViewHistoryTripId(null)} 
        />
      )}
    </div>
  )
}

export default TripList