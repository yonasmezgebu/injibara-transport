import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Clock, UserCheck, Bus, MapPin, BarChart3, Star, Lightbulb, Circle } from 'lucide-react'
import api from '../../services/api'

const formatDate = (value) => {
  if (!value) return '—'
  return String(value).split('T')[0]
}

const StudentTrips = () => {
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

  // Real-time updates via SSE (opened once)
  useEffect(() => {
    const url = api.defaults.baseURL + '/trips/live-updates'
    const eventSource = new EventSource(url)

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'location_update') {
          setTrips(prevTrips => prevTrips.map(trip =>
            trip.trip_id === data.trip_id ? { ...trip, current_location: data.current_location } : trip
          ))
        }
        if (data.type === 'trip_update' && data.trip) {
          setTrips(prevTrips => prevTrips.map(trip =>
            trip.trip_id === data.trip.trip_id ? { ...trip, ...data.trip } : trip
          ))
        }
      } catch (err) {
        console.error('SSE parsing error', err)
      }
    }

    return () => eventSource.close()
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

  const getOccupancyStatus = (trip) => {
    const capacity = Number(trip.capacity) || 0
    const expected = Number(trip.expected_passenger_count) || 0
    if (capacity <= 0) return { text: 'Available', color: '#16a34a', class: 'success' }
    const ratio = (expected / capacity) * 100
    if (ratio < 60) return { text: `Available (${expected}/${capacity})`, color: '#16a34a', class: 'success' }
    if (ratio < 90) return { text: `Limited Seats (${expected}/${capacity})`, color: '#d97706', class: 'warning' }
    return { text: `Full (${expected}/${capacity})`, color: '#dc2626', class: 'danger' }
  }

  if (loading) return <div className="loading-spinner">Loading schedule...</div>

  return (
    <div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2>Student Transport Schedule</h2>
            <p style={{ margin: 0 }}>Check bus schedules, occupancy, and manage your trip feedback</p>
          </div>
          <Link to="/student-feedback" className="btn btn-primary">
            My Feedback History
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

      <div className="grid">
        {trips.map((trip) => {
          const occupancy = getOccupancyStatus(trip)
          return (
            <div key={trip.trip_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>{trip.route}</h3>
                <span className={`badge badge-${occupancy.class}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Circle size={8} fill={occupancy.color} color={occupancy.color} />
                  {occupancy.text}
                </span>
              </div>
              <hr style={{ margin: '0.5rem 0' }} />
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Calendar size={15} /> Date:</strong> {formatDate(trip.trip_date)}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Clock size={15} /> Time:</strong> {trip.trip_time}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><UserCheck size={15} /> Driver:</strong> {trip.driver_name || 'TBA'}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Bus size={15} /> Vehicle:</strong> {trip.registration_number || 'TBA'}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><MapPin size={15} /> Location:</strong> {trip.current_location ? <span className="badge badge-info">{trip.current_location}</span> : '—'}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><BarChart3 size={15} /> Status:</strong> <span className={`badge ${getStatusClass(trip.status)}`}>{trip.status}</span></p>

              {trip.status === 'completed' && (
                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e7eb' }}>
                  {trip.rating ? (
                    <>
                      <p style={{ margin: '0 0 0.25rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong>Your Rating:</strong>
                        <span style={{ color: '#ff9800', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          {[...Array(5)].map((_, idx) => (
                            <Star key={idx} size={14} fill={idx < trip.rating ? 'currentColor' : 'none'} color={idx < trip.rating ? '#ff9800' : '#cbd5e1'} />
                          ))}
                        </span>
                      </p>
                      {trip.comment && (
                        <p style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', color: '#475569' }}>
                          "{trip.comment}"
                        </p>
                      )}
                      <Link
                        to={`/student-feedback?tripId=${trip.trip_id}`}
                        className="btn btn-sm btn-outline"
                        style={{ width: '100%', textAlign: 'center', display: 'block' }}
                      >
                        Edit / Delete Feedback
                      </Link>
                    </>
                  ) : (
                    <Link
                      to={`/student-feedback?tripId=${trip.trip_id}`}
                      className="btn btn-sm btn-primary"
                      style={{ width: '100%', textAlign: 'center', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <Star size={15} fill="currentColor" /> Rate This Trip
                    </Link>
                  )}
                </div>
              )}
            </div>
          )
        })}
        {trips.length === 0 && (
          <div className="card">
            <p style={{ textAlign: 'center' }}>No trips found for your search criteria.</p>
          </div>
        )}
      </div>

      <div className="alert alert-info" style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Lightbulb size={16} /> Tip:</strong>
        <span>Check occupancy status before heading to the bus stop.</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Circle size={10} fill="#16a34a" color="#16a34a" /> Available = Plenty of seats</span>
        <span>|</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Circle size={10} fill="#d97706" color="#d97706" /> Limited = Few seats left</span>
        <span>|</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Circle size={10} fill="#dc2626" color="#dc2626" /> Full = Bus is full</span>
      </div>
    </div>
  )
}

export default StudentTrips
