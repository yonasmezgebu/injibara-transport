import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import api from '../../services/api'

const formatDate = (value) => (value ? String(value).split('T')[0] : '—')

const StaffTrips = () => {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState({ route: '', date: '' })

  const fetchTrips = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search.date) params.append('date', search.date)
      if (search.route) params.append('route', search.route)
      
      const response = await api.get(`/trips?${params}`)
      setTrips(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      console.error('Failed to fetch trips:', error)
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => {
    fetchTrips()
  }, [fetchTrips])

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

  if (loading) return <div className="loading-spinner">Loading schedule...</div>

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>Upcoming Trip Schedule</h2>
          <Link to="/request-transport" className="btn btn-primary">
            + Request Trip
          </Link>
        </div>
        
        <div className="filters">
          <input
            type="date"
            value={search.date}
            onChange={(e) => setSearch({ ...search, date: e.target.value })}
            className="form-input"
            placeholder="Filter by date"
          />
          <input
            type="text"
            value={search.route}
            onChange={(e) => setSearch({ ...search, route: e.target.value })}
            className="form-input"
            placeholder="Search by route"
          />
          <button 
            className="btn btn-outline" 
            onClick={() => setSearch({ route: '', date: '' })}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Time</th>
              <th scope="col">Route</th>
              <th scope="col">Driver</th>
              <th scope="col">Vehicle</th>
              <th scope="col">Status</th>
              <th scope="col">Location</th>
              <th scope="col">Your Rating</th>
              <th scope="col">Your Comment</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((trip) => (
              <tr key={trip.trip_id} className="fade-row">
                <td>{formatDate(trip.trip_date)}</td>
                <td>{trip.trip_time}</td>
                <td>{trip.route}</td>
                <td>{trip.driver_name || 'TBA'}</td>
                <td>{trip.registration_number || 'TBA'}</td>
                <td>
                  <span className={`badge ${getStatusClass(trip.status)}`}>
                    {trip.status}
                  </span>
                </td>
                <td>
                  {trip.current_location ? (
                    <span className="badge badge-info">{trip.current_location}</span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td>
                  {trip.rating ? (
                    <span aria-label={`Rating: ${trip.rating} stars`} title={`${trip.rating} stars`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {trip.rating}<Star size={14} fill="#ff9800" color="#ff9800" />
                      <span className="sr-only">({trip.rating} stars)</span>
                    </span>
                  ) : (
                    <span aria-label="Not rated">—</span>
                  )}
                </td>
                <td>
                  {trip.comment ? (
                    <span>{trip.comment}</span>
                  ) : (
                    <span aria-label="No comment">—</span>
                  )}
                </td>
                <td>
                  {trip.status === 'completed' && !trip.rating && (
                    <Link 
                      to={`/feedback/new?tripId=${trip.trip_id}`} 
                      className="btn btn-sm btn-outline"
                      aria-label={`Rate trip to ${trip.route}`}
                    >
                      Rate Trip
                    </Link>
                  )}
                  {trip.status === 'completed' && trip.rating && (
                    <Link
                      to={`/feedback/new?tripId=${trip.trip_id}`}
                      className="btn btn-sm btn-outline"
                      aria-label={`Edit or delete feedback for ${trip.route}`}
                    >
                      Edit / Delete
                    </Link>
                  )}
                  {trip.status === 'scheduled' && (
                    <span className="badge badge-info">Available</span>
                  )}
                </td>
              </tr>
            ))}
            {trips.length === 0 && (
              <tr>
                <td colSpan="10" style={{ textAlign: 'center' }}>No trips found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StaffTrips