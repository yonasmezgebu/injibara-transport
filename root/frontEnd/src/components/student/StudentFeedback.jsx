import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../services/api'

const formatDate = (value) => {
  if (!value) return '—'
  return String(value).split('T')[0]
}

const StudentFeedback = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tripIdParam = searchParams.get('tripId')

  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [myFeedback, setMyFeedback] = useState([])
  const [completedTrips, setCompletedTrips] = useState([])

  // Form state (used for both creating new feedback and editing existing feedback)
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

      // If URL has ?tripId=, pre-fill form for editing (if already rated) or new feedback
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
      console.error('Failed to load student feedback data:', err)
      setError(err.response?.data?.error || 'Failed to load feedback data')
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
    if (!window.confirm('Are you sure you want to delete this feedback? You can submit a new comment for this trip afterwards.')) {
      return
    }
    setError('')
    setSuccess('')
    try {
      await api.delete(`/feedback/${feedbackId}`)
      setSuccess('Feedback deleted. You can submit a new rating and comment for this trip anytime.')
      if (editingFeedbackId === feedbackId) {
        setEditingFeedbackId(null)
        setRating(0)
        setComment('')
      }
      await loadData()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete feedback')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedTripId) {
      setError('Please select a completed trip to rate')
      return
    }
    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5 stars')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      if (editingFeedbackId) {
        await api.put(`/feedback/${editingFeedbackId}`, {
          rating,
          comment
        })
        setSuccess('Your feedback has been updated!')
      } else {
        await api.post('/feedback', {
          trip_id: Number(selectedTripId),
          rating,
          comment
        })
        setSuccess('Thank you! Your feedback has been saved and is shown below.')
      }
      // Refresh list and reset selection cleanly so user sees their saved comment right away
      const [feedbackRes, tripsRes] = await Promise.all([
        api.get('/feedback/my'),
        api.get('/trips?status=completed')
      ])
      setMyFeedback(Array.isArray(feedbackRes.data) ? feedbackRes.data : [])
      setCompletedTrips(Array.isArray(tripsRes.data) ? tripsRes.data : [])
      resetForm()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save feedback')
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
            transition: 'color 0.2s',
            padding: '0 0.25rem'
          }}
        >
          ★
        </button>
      )
    }
    return stars
  }

  const getRatingLabel = (ratingValue) => {
    const labels = {
      1: 'Poor - Very dissatisfied',
      2: 'Fair - Below expectations',
      3: 'Good - Satisfactory',
      4: 'Very Good - Above expectations',
      5: 'Excellent - Highly satisfied'
    }
    return labels[ratingValue] || ''
  }

  const ratedTripIds = new Set(myFeedback.map(f => String(f.trip_id)))
  const selectedTrip = completedTrips.find(t => String(t.trip_id) === String(selectedTripId))
    || myFeedback.find(f => String(f.trip_id) === String(selectedTripId))

  const unratedTrips = completedTrips.filter(t => !ratedTripIds.has(String(t.trip_id)))

  if (pageLoading) {
    return <div className="loading-spinner">Loading feedback...</div>
  }

  return (
    <div>
      {/* Feedback Submission / Edit Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2>{editingFeedbackId ? 'Edit Your Feedback' : 'Rate & Comment on a Trip'}</h2>
            <p style={{ margin: 0, color: '#64748b' }}>
              {editingFeedbackId
                ? 'Update your rating or comment below, or delete it to submit a fresh one.'
                : 'Share your experience for any completed trip. You can view, edit, or delete your comments anytime.'}
            </p>
          </div>
          <button className="btn btn-outline" onClick={() => navigate('/student-schedule')}>
            ← Back to Schedule
          </button>
        </div>

        {error && <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="student-trip-select">Completed Trip *</label>
            <select
              id="student-trip-select"
              className="form-select"
              value={selectedTripId}
              onChange={(e) => handleSelectTrip(e.target.value)}
              disabled={!!editingFeedbackId}
            >
              <option value="">-- Select a completed trip --</option>
              {unratedTrips.length > 0 && (
                <optgroup label="Unrated Completed Trips">
                  {unratedTrips.map(t => (
                    <option key={t.trip_id} value={t.trip_id}>
                      {formatDate(t.trip_date)} — {t.route} (Driver: {t.driver_name || 'TBA'})
                    </option>
                  ))}
                </optgroup>
              )}
              {myFeedback.length > 0 && (
                <optgroup label="Already Rated (select to edit)">
                  {myFeedback.map(f => (
                    <option key={`rated-${f.feedback_id}`} value={f.trip_id}>
                      {formatDate(f.trip_date)} — {f.route} (Rated {f.rating}★)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {completedTrips.length === 0 && (
              <small style={{ color: '#64748b', display: 'block', marginTop: '0.4rem' }}>
                No completed trips are available to rate yet.
              </small>
            )}
          </div>

          {selectedTrip && (
            <div style={{ marginBottom: '1.25rem', padding: '1rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <p style={{ margin: '0.2rem 0' }}><strong>Route:</strong> {selectedTrip.route}</p>
              <p style={{ margin: '0.2rem 0' }}><strong>Date:</strong> {formatDate(selectedTrip.trip_date)}</p>
              <p style={{ margin: '0.2rem 0' }}><strong>Time:</strong> {selectedTrip.trip_time || '—'}</p>
              <p style={{ margin: '0.2rem 0' }}><strong>Driver:</strong> {selectedTrip.driver_name || 'TBA'}</p>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Your Rating *</label>
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {renderStars()}
            </div>
            {rating > 0 && (
              <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.5rem' }}>
                {getRatingLabel(rating)}
              </p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="student-comment">Your Comments</label>
            <textarea
              id="student-comment"
              className="form-textarea"
              rows="4"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience... Was the bus on time? Was the driver professional? Was the bus clean? Any suggestions?"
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
              {loading
                ? 'Saving...'
                : editingFeedbackId
                  ? 'Update Feedback'
                  : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>

      {/* My Submitted Feedback History Card */}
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
                {myFeedback.map((feedback) => (
                  <tr key={feedback.feedback_id}>
                    <td>{formatDate(feedback.trip_date)}</td>
                    <td>{feedback.route}</td>
                    <td>{feedback.driver_name || 'TBA'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span style={{ color: '#ff9800', fontSize: '1.05rem' }}>
                        {'★'.repeat(feedback.rating)}{'☆'.repeat(5 - feedback.rating)}
                      </span>
                    </td>
                    <td style={{ maxWidth: '300px', wordBreak: 'break-word' }}>
                      {feedback.comment || <span style={{ color: '#94a3b8' }}>No comment</span>}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(feedback.submitted_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => handleEdit(feedback)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(feedback.feedback_id)}
                        >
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
            You haven't submitted any feedback yet. Select a completed trip above to rate and comment!
          </div>
        )}
      </div>
    </div>
  )
}

export default StudentFeedback
