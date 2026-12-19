import React, { useState, useEffect } from 'react'
import { AlertTriangle, XCircle } from 'lucide-react'
import api from '../../services/api'
import LocationHistoryModal from '../common/LocationHistoryModal'

const DriverTrips = () => {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [hours, setHours] = useState({ weekly_hours: 0, max_hours: 48 })
  
  // Location Update State
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [selectedTripId, setSelectedTripId] = useState(null)
  const [viewHistoryTripId, setViewHistoryTripId] = useState(null)
  const [checkpoint, setCheckpoint] = useState('')
  const checkpoints = ['Main Gate', 'College Buildings', 'Staff Quarters', 'Fuel Station', 'Maintenance Garage', 'Off-Campus']

  useEffect(() => {
    fetchTrips()
    fetchHours()

    // Real-time location updates via SSE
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
      const response = await api.get('/trips')
      setTrips(response.data)
    } catch (error) {
      console.error('Failed to fetch trips:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchHours = async () => {
    try {
      const response = await api.get('/drivers/me/hours')
      setHours(response.data)
    } catch (error) {
      console.error('Failed to fetch hours:', error)
    }
  }

  const updateTripStatus = async (tripId, status) => {
    try {
      await api.put(`/trips/${tripId}/status`, { status })
      fetchTrips()
      fetchHours()
    } catch (error) {
      alert('Failed to update status')
    }
  }

  const acknowledgeTrip = async (tripId, status) => {
    try {
      await api.put(`/trips/${tripId}/acknowledge`, { status })
      fetchTrips()
    } catch (error) {
      alert('Failed to acknowledge assignment')
    }
  }

  const handleLocationUpdate = async (e) => {
    e.preventDefault()
    if (!checkpoint) return

    try {
      await api.post(`/trips/${selectedTripId}/location`, { checkpoint })
      setShowLocationModal(false)
      setCheckpoint('')
      fetchTrips()
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to update location')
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

  if (loading) return <div className="loading-spinner">Loading trips...</div>

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>My Weekly Hours</h2>
        </div>
        <div className="hours-display">
          <div className="hours-used">
            {hours.weekly_hours} / {hours.max_hours} hours used
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${Math.min(100, (hours.weekly_hours / (hours.max_hours || 48)) * 100)}%` }}
            ></div>
          </div>
          {hours.weekly_hours >= hours.max_hours * 0.8 && (
            <div className="alert alert-warning">
            <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Warning: You are approaching your weekly hour limit
            </div>
          )}
          {hours.weekly_hours >= hours.max_hours && (
            <div className="alert alert-danger">
            <XCircle size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> You have reached your maximum weekly hours. Cannot accept more trips.
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>My Assigned Trips</h2>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Route</th>
              <th>Vehicle</th>
              <th>Assignment</th>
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
                <td>{trip.registration_number || 'Not assigned'}</td>
                <td>
                  <span className={`badge ${
                    trip.acknowledgement_status === 'accepted' ? 'badge-success' 
                    : trip.acknowledgement_status === 'declined' ? 'badge-danger' 
                    : 'badge-warning'
                  }`}>
                    {trip.acknowledgement_status === 'pending' ? 'Pending' : 
                     trip.acknowledgement_status === 'accepted' ? 'Accepted' : 'Declined'}
                  </span>
                </td>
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
                  {trip.acknowledgement_status === 'pending' && trip.status !== 'cancelled' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn btn-sm btn-success" 
                        onClick={() => acknowledgeTrip(trip.trip_id, 'accepted')}
                      >
                        Accept
                      </button>
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => acknowledgeTrip(trip.trip_id, 'declined')}
                      >
                        Decline
                      </button>
                    </div>
                  )}
                  {trip.acknowledgement_status === 'accepted' && trip.status === 'scheduled' && (
                    <button 
                      className="btn btn-sm btn-primary" 
                      onClick={() => updateTripStatus(trip.trip_id, 'in_progress')}
                    >
                      Start Trip
                    </button>
                  )}
                  {trip.acknowledgement_status === 'accepted' && trip.status === 'in_progress' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn btn-sm btn-warning" 
                        onClick={() => updateTripStatus(trip.trip_id, 'delayed')}
                      >
                        Report Delay
                      </button>
                      <button 
                        className="btn btn-sm btn-success" 
                        onClick={() => updateTripStatus(trip.trip_id, 'completed')}
                      >
                        Complete Trip
                      </button>
                      <button 
                        className="btn btn-sm btn-info" 
                        onClick={() => { setSelectedTripId(trip.trip_id); setShowLocationModal(true); }}
                      >
                        Update Location
                      </button>
                    </div>
                  )}
                  {trip.acknowledgement_status === 'accepted' && trip.status === 'delayed' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn btn-sm btn-primary" 
                        onClick={() => updateTripStatus(trip.trip_id, 'in_progress')}
                      >
                        Resume Trip
                      </button>
                      <button 
                        className="btn btn-sm btn-success" 
                        onClick={() => updateTripStatus(trip.trip_id, 'completed')}
                      >
                        Complete Trip
                      </button>
                      <button 
                        className="btn btn-sm btn-info" 
                        onClick={() => { setSelectedTripId(trip.trip_id); setShowLocationModal(true); }}
                      >
                        Update Location
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {trips.length === 0 && (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                  No trips assigned yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Location Update Modal */}
      {showLocationModal && (
        <div className="modal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="modal-content card" style={{ padding: '2rem', minWidth: '300px' }}>
            <h3>Update Trip Location</h3>
            <form onSubmit={handleLocationUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <select 
                className="form-select" 
                value={checkpoint} 
                onChange={(e) => setCheckpoint(e.target.value)}
                required
              >
                <option value="">Select Checkpoint...</option>
                {checkpoints.map(cp => <option key={cp} value={cp}>{cp}</option>)}
              </select>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowLocationModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={!checkpoint}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Location History Modal */}
      {viewHistoryTripId && (
        <LocationHistoryModal 
          tripId={viewHistoryTripId} 
          onClose={() => setViewHistoryTripId(null)} 
        />
      )}
    </div>
  )
}

export default DriverTrips