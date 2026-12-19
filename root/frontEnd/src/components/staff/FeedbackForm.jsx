import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Star, ArrowLeft } from 'lucide-react'
import api from '../../services/api'

const formatDate = (value) => {
  if (!value) return '—'
  return String(value).split('T')[0]
}

const getErrorMessage = (err, fallback) => {
  const data = err?.response?.data
  if (typeof data?.error === 'string' && data.error.trim()) return data.error
  if (typeof data?.error?.message === 'string' && data.error.message.trim()) return data.error.message
  if (typeof data?.message === 'string' && data.message.trim()) return data.message
  if (!err?.response) return 'Cannot reach server. Please make sure the backend is running on http://localhost:5000.'
  return fallback
}

const FeedbackForm = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tripIdParam = searchParams.get('tripId')

  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [myFeedback, setMyFeedback] = useState([])
  const [completedTrips, setCompletedTrips] = useState([])
  const [selectedTripId, setSelectedTripId] = useState(tripIdParam || '')
  const [editingFeedbackId, setEditingFeedbackId] = useState(null)
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')

  const loadData = useCallback(async () => {
    setPageLoading(true)
    try {
      const [feedbackRes, tripsRes] = await Promise.all([
        api.get('/feedback/my'),
        api.get('/trips?status=completed')
      ])
      const feedbackList = Array.isArray(feedbackRes.data) ? feedbackRes.data : []
      const tripsList = Array.isArray(tripsRes.data) ? tripsRes.data : []
      setMyFeedback(feedbackList)
      setCompletedTrips(tripsList)
      setError('')

      if (tripIdParam) {
        const existing = feedbackList.find(f => String(f.trip_id) === String(tripIdParam))
        setSelectedTripId(String(tripIdParam))
        if (existing) {
          setEditingFeedbackId(existing.feedback_id)
          setRating(Number(existing.rating) || 0)
          setComment(existing.comment || '')
        } else {
          setEditingFeedbackId(null)
          setRating(0)
          setComment('')
        }
      }
    } catch (err) {
      console.error('Failed to load feedback data:', err)
      setError(err?.response?.data?.error || 'Failed to load feedback data')
    } finally {
      setPageLoading(false)
    }
  }, [tripIdParam])

  useEffect(() => {
    loadData()
  }, [loadData])

  const resetForm = () => {
    setSelectedTripId('')
    setEditingFeedbackId(null)
    setRating(0)
    setHoverRating(0)
    setComment('')
    if (tripIdParam) {
      setSearchParams({})
    }
  }

  const handleSelectTrip = (newTripId) => {
    setError('')
    setSuccess('')
    setSelectedTripId(newTripId)
    if (!newTripId) {
      setEditingFeedbackId(null)
      setRating(0)
      setComment('')
      return
    }
    const existing = myFeedback.find(f => String(f.trip_id) === String(newTripId))
    if (existing) {
      setEditingFeedbackId(existing.feedback_id)
      setRating(Number(existing.rating) || 0)
      setComment(existing.comment || '')
    } else {
      setEditingFeedbackId(null)
      setRating(0)
      setComment('')
    }
  }

  const handleEdit = (feedback) => {
    setError('')
    setSuccess('')
    setSelectedTripId(String(feedback.trip_id))
    setEditingFeedbackId(feedback.feedback_id)
    setRating(Number(feedback.rating) || 0)
    setComment(feedback.comment || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (feedbackId) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) return
    setError('')
    setSuccess('')
    try {
      await api.delete(`/feedback/${feedbackId}`)
      setSuccess('Feedback deleted successfully. You can rate this trip again anytime.')
      if (editingFeedbackId === feedbackId) {
        resetForm()
      }
      await loadData()
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to delete feedback')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedTripId) {
      setError('Please select a completed trip')
      return
    }
    if (rating < 1 || rating > 5) {
      setError('Please select a rating')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      if (editingFeedbackId) {
        await api.put(`/feedback/${editingFeedbackId}`, { rating, comment })
        setSuccess('Your feedback has been updated!')
      } else {
        await api.post('/feedback', {
          trip_id: Number(selectedTripId),
          rating,
          comment
        })
        setSuccess('Thank you! Your feedback has been submitted.')
      }
      const [feedbackRes, tripsRes] = await Promise.all([
        api.get('/feedback/my'),
        api.get('/trips?status=completed')
      ])
      setMyFeedback(Array.isArray(feedbackRes.data) ? feedbackRes.data : [])
      setCompletedTrips(Array.isArray(tripsRes.data) ? tripsRes.data : [])
      resetForm()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save feedback'))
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
            cursor: 'pointer',
            color: (hoverRating || rating) >= i ? '#ff9800' : '#cbd5e1',
            transition: 'color 0.2s',
            display: 'inline-flex',
            alignItems: 'center',
            padding: '0 0.15rem'
          }}
        >
          <Star size={28} fill={(hoverRating || rating) >= i ? 'currentColor' : 'none'} />
          <span className="sr-only">Rate {i} stars</span>
        </button>
      )
    }
    return stars
  }

  const ratedTripIds = new Set(myFeedback.map(f => String(f.trip_id)))
  const unratedTrips = completedTrips.filter(t => !ratedTripIds.has(String(t.trip_id)))
  const selectedTrip = completedTrips.find(t => String(t.trip_id) === String(selectedTripId))
    || myFeedback.find(f => String(f.trip_id) === String(selectedTripId))

  if (pageLoading) return <div className="loading-spinner">Loading feedback...</div>

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2>{editingFeedbackId ? 'Edit Trip Feedback' : 'Rate Your Trip'}</h2>
          <button className="btn btn-outline" onClick={() => navigate('/schedule')} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ArrowLeft size={16} /> Back to Schedule
          </button>
        </div>

        {error && <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="trip-select">Completed Trip *</label>
            <select
              id="trip-select"
              className="form-select"
              value={selectedTripId}
              onChange={(e) => handleSelectTrip(e.target.value)}
              disabled={!!editingFeedbackId}
            >
              <option value="">-- Select a Trip --</option>
              {unratedTrips.length > 0 && (
                <optgroup label="Unrated Completed Trips">
                  {unratedTrips.map(t => (
                    <option key={t.trip_id} value={t.trip_id}>
                      {formatDate(t.trip_date)} — {t.route} (Driver: {t.driver_name || 'N/A'})
                    </option>
                  ))}
                </optgroup>
              )}
              {myFeedback.length > 0 && (
                <optgroup label="Already Rated (select to edit)">
                  {myFeedback.map(f => (
                    <option key={`rated-${f.feedback_id}`} value={f.trip_id}>
                      {formatDate(f.trip_date)} — {f.route} (Rated {f.rating}/5)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {selectedTrip && (
            <div className="trip-info" style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <p><strong>Route:</strong> {selectedTrip.route}</p>
              <p><strong>Date:</strong> {formatDate(selectedTrip.trip_date)}</p>
              <p><strong>Time:</strong> {selectedTrip.trip_time || '—'}</p>
              <p><strong>Driver:</strong> {selectedTrip.driver_name || 'N/A'}</p>
              <p><strong>Vehicle:</strong> {selectedTrip.registration_number || 'N/A'}</p>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Your Rating *</label>
            <div className="star-rating" style={{ display: 'flex', gap: '0.25rem' }}>
              {renderStars()}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {rating > 0 && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#ff9800' }}>
                  {[...Array(rating)].map((_, idx) => <Star key={idx} size={14} fill="currentColor" />)}
                </span>
              )}
              <span>
                {rating === 1 && 'Poor - Very dissatisfied'}
                {rating === 2 && 'Fair - Below expectations'}
                {rating === 3 && 'Good - Satisfactory'}
                {rating === 4 && 'Very Good - Above expectations'}
                {rating === 5 && 'Excellent - Highly satisfied'}
              </span>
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

          <div className="form-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {editingFeedbackId && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleDelete(editingFeedbackId)}
                disabled={loading}
              >
                Delete Feedback
              </button>
            )}
            {(selectedTripId || editingFeedbackId) && (
              <button type="button" className="btn btn-outline" onClick={resetForm} disabled={loading}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={loading || !selectedTripId}>
              {loading ? 'Saving...' : editingFeedbackId ? 'Update Feedback' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>My Feedback History ({myFeedback.length})</h2>
        </div>

        {myFeedback.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Route</th>
                  <th>Driver</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myFeedback.map((fb) => (
                  <tr key={fb.feedback_id}>
                    <td>{formatDate(fb.trip_date)}</td>
                    <td>{fb.route}</td>
                    <td>{fb.driver_name || 'N/A'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span style={{ color: '#ff9800', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        {[...Array(5)].map((_, idx) => (
                          <Star key={idx} size={15} fill={idx < fb.rating ? 'currentColor' : 'none'} color={idx < fb.rating ? '#ff9800' : '#cbd5e1'} />
                        ))}
                      </span>
                    </td>
                    <td style={{ maxWidth: '300px', wordBreak: 'break-word' }}>{fb.comment || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(fb.submitted_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => handleEdit(fb)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(fb.feedback_id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="alert alert-info">
            You haven't submitted any feedback yet.
          </div>
        )}
      </div>
    </div>
  )
}

export default FeedbackForm
