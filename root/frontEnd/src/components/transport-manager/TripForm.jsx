import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, RefreshCw, Pencil, Plus, ArrowLeft, AlertTriangle, Info, Save } from 'lucide-react'
import api from '../../services/api'

const TripForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [fetchingTrip, setFetchingTrip] = useState(isEditing)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [drivers, setDrivers] = useState([])
  const [vehicles, setVehicles] = useState([])

  const [formData, setFormData] = useState({
    trip_date: '',
    trip_time: '',
    route: '',
    purpose: '',
    category: 'regular',
    expected_passenger_count: 0,
    driver_id: '',
    vehicle_id: ''
  })

  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceData, setRecurrenceData] = useState({
    recurrence_pattern: 'daily',
    recurrence_interval: 1,
    days_of_week: '',
    day_of_month: 1,
    end_date: '',
    max_occurrences: ''
  })

  // Format DB date string to YYYY-MM-DD for <input type="date">
  const formatDateForInput = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    if (isNaN(d)) return dateStr
    return d.toISOString().split('T')[0]
  }

  // Format DB time string to HH:MM for <input type="time">
  const formatTimeForInput = (timeStr) => {
    if (!timeStr) return ''
    return String(timeStr).substring(0, 5)
  }

  useEffect(() => {
    fetchDrivers()
    fetchVehicles()
    if (isEditing) fetchTrip()
  }, [])

  const fetchDrivers = async () => {
    try {
      const response = await api.get('/drivers')
      setDrivers(response.data)
    } catch (err) {
      console.error('Failed to fetch drivers:', err)
    }
  }

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles?status=active')
      setVehicles(response.data)
    } catch (err) {
      console.error('Failed to fetch vehicles:', err)
    }
  }

  const fetchTrip = async () => {
    setFetchingTrip(true)
    try {
      const response = await api.get(`/trips/${id}`)
      const trip = response.data
      setFormData({
        trip_date: formatDateForInput(trip.trip_date),
        trip_time: formatTimeForInput(trip.trip_time),
        route: trip.route || '',
        purpose: trip.purpose || '',
        category: trip.category || 'regular',
        expected_passenger_count: trip.expected_passenger_count || 0,
        driver_id: trip.driver_id || '',
        vehicle_id: trip.vehicle_id || ''
      })
    } catch (err) {
      setError('Failed to load trip data. Please go back and try again.')
    } finally {
      setFetchingTrip(false)
    }
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleRecurrenceChange = (e) => {
    setRecurrenceData({ ...recurrenceData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      if (isEditing) {
        await api.put(`/trips/${id}`, formData)
        setSuccess('Trip updated successfully! Redirecting...')
        setTimeout(() => navigate('/trips'), 1200)
      } else {
        if (isRecurring) {
          const payload = {
            ...formData,
            ...recurrenceData,
            start_date: formData.trip_date
          }
          await api.post('/trips/recurring', payload)
        } else {
          await api.post('/trips', formData)
        }
        navigate('/trips')
      }
    } catch (err) {
      setError(err.response?.data?.error || `Failed to ${isEditing ? 'update' : 'create'} trip`)
    } finally {
      setLoading(false)
    }
  }

  const routes = [
    'Campus to Injibara Town',
    'Campus to Zengena',
    'Campus to Chagni',
    'Campus to Dangila',
    'Campus to Staff Housing'
  ]

  if (fetchingTrip) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: '#3b82f6' }}><RefreshCw size={32} /></div>
        <p style={{ color: '#475569' }}>Loading trip details...</p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-header" style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isEditing ? <><Pencil size={20} /> Edit Trip</> : <><Plus size={20} /> Create New Trip</>}
          </h2>
          {isEditing && (
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
              Trip ID: <strong>#{id}</strong> — Changes will reflect across all dashboards instantly.
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => navigate('/trips')}
          style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Back to Trips
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem', borderRadius: '8px', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={16} style={{ flexShrink: 0 }} /> <span>{error}</span>
        </div>
      )}
      {success && (
        <div style={{
          background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px',
          padding: '0.85rem 1rem', marginBottom: '1.5rem', color: '#166534', fontWeight: '600',
          display: 'flex', alignItems: 'center', gap: '8px'
        }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} /> <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid">

          {/* Recurring toggle — only shown on create */}
          {!isEditing && (
            <div className="form-group full-width" style={{
              marginBottom: '1rem', background: '#f8fafc', padding: '1rem',
              borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem'
            }}>
              <input
                type="checkbox"
                id="isRecurring"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                style={{ width: '18px', height: '18px' }}
              />
              <label htmlFor="isRecurring" style={{ margin: 0, fontWeight: '600', color: '#3b82f6', cursor: 'pointer' }}>
                Set as Recurring Trip
              </label>
            </div>
          )}

          {/* Recurrence rules */}
          {!isEditing && isRecurring && (
            <div className="full-width" style={{
              background: '#f0f9ff', padding: '1.5rem', borderRadius: '8px',
              marginBottom: '1.5rem', border: '1px solid #bae6fd'
            }}>
              <h3 style={{ marginTop: 0, color: '#0369a1', fontSize: '1.1rem', marginBottom: '1rem' }}>Recurrence Rules</h3>
              <div className="grid">
                <div className="form-group">
                  <label className="form-label">Pattern *</label>
                  <select name="recurrence_pattern" className="form-select" value={recurrenceData.recurrence_pattern} onChange={handleRecurrenceChange}>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Interval (Every X {recurrenceData.recurrence_pattern.replace('ly', 's')}) *</label>
                  <input type="number" name="recurrence_interval" className="form-input" value={recurrenceData.recurrence_interval} onChange={handleRecurrenceChange} min="1" />
                </div>

                {recurrenceData.recurrence_pattern === 'weekly' && (
                  <div className="form-group full-width">
                    <label className="form-label">Days of Week (comma separated: 0=Sun, 1=Mon, ..., 6=Sat) *</label>
                    <input type="text" name="days_of_week" className="form-input" placeholder="e.g., 1,3,5" value={recurrenceData.days_of_week} onChange={handleRecurrenceChange} />
                  </div>
                )}

                {recurrenceData.recurrence_pattern === 'monthly' && (
                  <div className="form-group">
                    <label className="form-label">Day of Month *</label>
                    <input type="number" name="day_of_month" className="form-input" value={recurrenceData.day_of_month} onChange={handleRecurrenceChange} min="1" max="31" />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">End Date (Optional)</label>
                  <input type="date" name="end_date" className="form-input" value={recurrenceData.end_date} onChange={handleRecurrenceChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Occurrences (Optional)</label>
                  <input type="number" name="max_occurrences" className="form-input" value={recurrenceData.max_occurrences} onChange={handleRecurrenceChange} min="1" />
                </div>
              </div>
            </div>
          )}

          {/* Trip Date */}
          <div className="form-group">
            <label className="form-label">{!isEditing && isRecurring ? 'Start Date *' : 'Trip Date *'}</label>
            <input
              type="date"
              name="trip_date"
              className="form-input"
              value={formData.trip_date}
              onChange={handleChange}
              required
            />
          </div>

          {/* Trip Time */}
          <div className="form-group">
            <label className="form-label">Trip Time *</label>
            <input
              type="time"
              name="trip_time"
              className="form-input"
              value={formData.trip_time}
              onChange={handleChange}
              required
            />
          </div>

          {/* Route */}
          <div className="form-group">
            <label className="form-label">Route *</label>
            <select
              name="route"
              className="form-select"
              value={formData.route}
              onChange={handleChange}
              required
            >
              <option value="">Select Route</option>
              {routes.map(route => (
                <option key={route} value={route}>{route}</option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select
              name="category"
              className="form-select"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="regular">Regular</option>
              <option value="special_event">Special Event</option>
              <option value="field_trip">Field Trip</option>
              <option value="weekend_program">Weekend Program</option>
              <option value="evening_class">Evening Class</option>
            </select>
          </div>

          {/* Expected Passengers */}
          <div className="form-group">
            <label className="form-label">Expected Passengers</label>
            <input
              type="number"
              name="expected_passenger_count"
              className="form-input"
              value={formData.expected_passenger_count}
              onChange={handleChange}
              min="0"
            />
          </div>

          {/* Driver */}
          <div className="form-group">
            <label className="form-label">Driver *</label>
            <select
              name="driver_id"
              className="form-select"
              value={formData.driver_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Driver</option>
              {drivers.map(driver => (
                <option key={driver.driver_id} value={driver.driver_id}>
                  {driver.full_name} (License: {driver.license_number})
                </option>
              ))}
            </select>
          </div>

          {/* Vehicle */}
          <div className="form-group">
            <label className="form-label">Vehicle *</label>
            <select
              name="vehicle_id"
              className="form-select"
              value={formData.vehicle_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Vehicle</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.vehicle_id} value={vehicle.vehicle_id}>
                  {vehicle.registration_number} - {vehicle.model} ({vehicle.capacity} seats)
                </option>
              ))}
            </select>
          </div>

          {/* Purpose */}
          <div className="form-group full-width">
            <label className="form-label">Purpose</label>
            <textarea
              name="purpose"
              className="form-textarea"
              rows="3"
              value={formData.purpose}
              onChange={handleChange}
              placeholder="Enter trip purpose"
            />
          </div>
        </div>

        {/* Edit mode info banner */}
        {isEditing && (
          <div style={{
            background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px',
            padding: '0.85rem 1rem', marginBottom: '1rem', color: '#9a3412', fontSize: '0.875rem',
            display: 'flex', alignItems: 'center', gap: '8px'
          }}>
            <Info size={16} style={{ flexShrink: 0 }} /> <span>Updating this trip will immediately refresh the Trip List and Fleet Dashboard for all users via real-time sync.</span>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/trips')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {loading
              ? (isEditing ? 'Updating...' : 'Creating...')
              : (isEditing ? <><Save size={16} /> Save Changes</> : <><CheckCircle2 size={16} /> Create Trip</>)}
          </button>
        </div>
      </form>
    </div>
  )
}

export default TripForm