import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../services/api'
import LoadingSpinner from '../common/LoadingSpinner'
import { useAuth } from '../../contexts/AuthContext'

const DocumentUpload = () => {
  const { user } = useAuth()
  const isManager = user?.role_name === 'transport_manager'
  const location = useLocation()
  const [vehicles, setVehicles] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(location.state?.vehicleId?.toString() || '')
  const [documentType, setDocumentType] = useState('insurance')
  const [file, setFile] = useState(null)
  const [expiryDate, setExpiryDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchingDocs, setFetchingDocs] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [documents, setDocuments] = useState([])

  useEffect(() => {
    fetchVehicles()
    
    // If a vehicle ID was passed in state, show a small success message indicating the connection
    if (location.state?.vehicleId) {
        setMessage('Vehicle added! Please upload its documents now.')
        setTimeout(() => setMessage(''), 5000)
    }
  }, [location.state])

  useEffect(() => {
    if (selectedVehicle) {
      fetchDocuments(selectedVehicle)
    } else {
      setDocuments([])
    }
  }, [selectedVehicle])

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles')
      setVehicles(response.data)
    } catch (error) {
      console.error('Failed to fetch vehicles:', error)
    }
  }

  const fetchDocuments = async (vehicleId) => {
    try {
      setFetchingDocs(true)
      const response = await api.get(`/vehicles/${vehicleId}/documents`)
      setDocuments(response.data)
    } catch (error) {
      console.error('Failed to fetch documents:', error)
    } finally {
      setFetchingDocs(false)
    }
  }

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setMessage('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedVehicle) {
      setError('Please select a vehicle')
      return
    }
    if (!file) {
      setError('Please select a file')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')

    const formData = new FormData()
    formData.append('vehicle_id', selectedVehicle)
    formData.append('document_type', documentType)
    formData.append('expiry_date', expiryDate)
    formData.append('document', file)

    try {
      await api.post('/vehicles/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setMessage('Document uploaded successfully!')
      setFile(null)
      setExpiryDate('')
      setDocumentType('insurance')
      // Reset file input
      document.getElementById('fileInput').value = ''
      fetchDocuments(selectedVehicle)
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to upload document')
    } finally {
      setLoading(false)
    }
  }

  const isExpiringSoon = (dateString) => {
    const expiry = new Date(dateString)
    const today = new Date()
    const diffTime = expiry.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays > 0 && diffDays <= 30
  }

  const isExpired = (dateString) => {
    const expiry = new Date(dateString)
    const today = new Date()
    return expiry.getTime() < today.getTime()
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>{isManager ? 'View Vehicle Documents' : 'Upload Vehicle Documents'}</h2>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {!isManager && (
        <>
          <form onSubmit={handleSubmit}>
            <div className="grid">
              <div className="form-group">
                <label className="form-label">Select Vehicle *</label>
                <select
                  className="form-select"
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                  required
                >
                  <option value="">Select Vehicle</option>
                  {vehicles.map(vehicle => (
                    <option key={vehicle.vehicle_id} value={vehicle.vehicle_id}>
                      {vehicle.registration_number} - {vehicle.model}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  required
                >
                  <option value="insurance">Insurance Certificate</option>
                  <option value="inspection">Inspection Certificate</option>
                  <option value="registration">Registration Certificate</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Expiry Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label">Document File * (PDF, JPG, PNG)</label>
                <input
                  type="file"
                  id="fileInput"
                  className="form-input"
                  onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  required
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Uploading...' : 'Upload Document'}
              </button>
            </div>
          </form>

          <hr style={{ margin: '2rem 0' }} />
        </>
      )}

      {/* If manager, they still need a way to select a vehicle if none is selected */}
      {isManager && (
        <div className="form-group" style={{ marginBottom: '2rem' }}>
          <label className="form-label">Select Vehicle to View Documents</label>
          <select
            className="form-select"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
          >
            <option value="">Select Vehicle</option>
            {vehicles.map(vehicle => (
              <option key={vehicle.vehicle_id} value={vehicle.vehicle_id}>
                {vehicle.registration_number} - {vehicle.model}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="card-header">
        <h3>Uploaded Documents {selectedVehicle && vehicles.find(v => v.vehicle_id.toString() === selectedVehicle.toString())?.registration_number}</h3>
      </div>
      
      {!selectedVehicle ? (
        <div className="alert alert-info">
          <p>Please select a vehicle to view its uploaded documents.</p>
        </div>
      ) : fetchingDocs ? (
        <LoadingSpinner />
      ) : documents.length === 0 ? (
        <div className="alert alert-info">
          <p>No documents found for this vehicle.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="modern-table" style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Type</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>File Name</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Uploaded By</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Expiry Date</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => {
                const expired = isExpired(doc.expiry_date)
                const expiringSoon = isExpiringSoon(doc.expiry_date)
                
                return (
                  <tr key={doc.document_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '12px', textTransform: 'capitalize' }}>{doc.document_type}</td>
                    <td style={{ padding: '12px' }}>{doc.original_filename}</td>
                    <td style={{ padding: '12px' }}>{doc.uploaded_by_name}</td>
                    <td style={{ padding: '12px' }}>{new Date(doc.expiry_date).toLocaleDateString()}</td>
                    <td style={{ padding: '12px' }}>
                      {expired ? (
                        <span style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>Expired</span>
                      ) : expiringSoon ? (
                        <span style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>Expiring Soon</span>
                      ) : (
                        <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>Valid</span>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <a href={`${api.defaults.baseURL.replace(/\/api\/?$/, '')}${doc.file_path}`} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.85rem' }}>
                        View
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default DocumentUpload