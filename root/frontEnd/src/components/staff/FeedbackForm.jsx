import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../services/api'

const FeedbackForm = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tripId = searchParams.get('tripId')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [trip, setTrip] = useState(null)
  const [completedTrips, setCompletedTrips] = useState([])
  const [selectedTripId, setSelectedTripId] = useState(tripId || '')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')

  useEffect(() => {
    if (selectedTripId) {
      fetchTripDetails(selectedTripId)
    } else {
      fetchCompletedTrips()
    }
  }, [selectedTripId])

  const fetchCompletedTrips = async () => {
    try {
      // Fetch all completed trips for this user to select from
      const response = await api.get('/trips?status=completed')
      // Ensure data is an array before filtering
      const data = Array.isArray(response.data) ? response.data : []
      // Only keep trips that haven't been rated yet
      const unratedTrips = data.filter(t => !t.rating)
      setCompletedTrips(unratedTrips)
    } catch (err) {
      console.error('Failed to fetch completed trips:', err)
    }
  }

  const fetchTripDetails = async (id) => {
    try {
      const response = await api.get(`/trips/${id}`)
      setTrip(response.data)
    } catch (err) {
      console.error('Failed to fetch trip details:', err)
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Trip not found'
      setError(typeof msg === 'string' ? msg : 'Trip not found')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (rating === 0) {
      setError('Please select a rating')
      return
    }
    
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      await api.post('/feedback', {
        trip_id: selectedTripId,
        rating,
        comment
      })
      setSuccess('Thank you for your feedback!')
      setTimeout(() => {
        navigate('/schedule')
      }, 2000)
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Failed to submit feedback'
      setError(typeof msg === 'string' ? msg : 'Failed to submit feedback')
    } finally {
      setLoading(false)
    }
  }

  const renderStars = () => {
    const stars = []
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          className="star-btn"
          aria-label={`Rate ${i} stars`}
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoverRating(i)}
          onMouseLeave={() => setHoverRating(0)}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '2rem',
            cursor: 'pointer',
            color: (hoverRating || rating) >= i ? '#ff9800' : '#ddd',
            transition: 'color 0.2s'
          }}
        >
          ★
          <span className="sr-only">Rate {i} stars</span>
        </button>
      )
    }
    return stars
  }

  if (!selectedTripId && completedTrips.length === 0) {
    return (
      <div className="card">
        <div className="alert alert-warning">
          You have no unrated completed trips.
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/schedule')}>
          Back to Schedule
        </button>
      </div>
    )
  }

  if (!selectedTripId) {
    return (
      <div className="card">
        <div className="card-header">
          <h2>Select a Trip to Rate</h2>
        </div>
        <div className="form-group" style={{ marginTop: '1rem' }}>
          <label className="form-label">Completed Trips</label>
          <select 
            className="form-select"
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
          >
            <option value="">-- Select a Trip --</option>
            {completedTrips.map(t => (
              <option key={t.trip_id} value={t.trip_id}>
                {t.trip_date} - {t.route} (Driver: {t.driver_name || 'N/A'})
              </option>
            ))}
          </select>
        </div>
        <div className="form-actions">
          <button className="btn btn-outline" onClick={() => navigate('/schedule')}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  if (error && !trip) {
    return (
      <div className="card">
        <div className="alert alert-danger">{error}</div>
        <button className="btn btn-primary" onClick={() => navigate('/schedule')}>
          Back to Schedule
        </button>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>Rate Your Trip</h2>
      </div>

      {trip && (
        <div className="trip-info" style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f9fafb', borderRadius: '8px' }}>
          <p><strong>Route:</strong> {trip.route}</p>
          <p><strong>Date:</strong> {trip.trip_date}</p>
          <p><strong>Time:</strong> {trip.trip_time}</p>
          <p><strong>Driver:</strong> {trip.driver_name || 'N/A'}</p>
          <p><strong>Vehicle:</strong> {trip.registration_number || 'N/A'}</p>
        </div>
      )}

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Your Rating *</label>
          <div className="star-rating" style={{ display: 'flex', gap: '0.25rem' }}>
            {renderStars()}
          </div>
          <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.5rem' }}>
            {rating === 1 && '⭐ Poor - Very dissatisfied'}
            {rating === 2 && '⭐⭐ Fair - Below expectations'}
            {rating === 3 && '⭐⭐⭐ Good - Satisfactory'}
            {rating === 4 && '⭐⭐⭐⭐ Very Good - Above expectations'}
            {rating === 5 && '⭐⭐⭐⭐⭐ Excellent - Highly satisfied'}
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="comment" className="form-label">Your Comments</label>
          <textarea
            id="comment"
            className="form-textarea"
            rows="4"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience... Was the driver professional? Was the bus clean? On time? Any suggestions for improvement?"
          />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/schedule')}>
            Skip
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>

      <div className="alert alert-info" style={{ marginTop: '1rem' }}>
        <strong>💡 Tip:</strong> Your feedback helps us improve service quality.
        Driver ratings are used for performance evaluation.
      </div>
    </div>
  )
}

export default FeedbackForm