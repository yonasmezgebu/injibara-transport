import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, X, Bus, Fuel, ArrowRight, BarChart3, Trophy, Hash, Car, FileText } from 'lucide-react'
import api from '../../services/api'
import LoadingSpinner from '../common/LoadingSpinner'
import { useAuth } from '../../contexts/AuthContext'

// ─── Trips For Vehicle Modal ─────────────────────────────────────────────────
const TripsForVehicleModal = ({ vehicle, onClose }) => {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchTrips = () => {
    setLoading(true)
    api.get(`/trips?vehicle_id=${vehicle.vehicle_id}`)
      .then(res => setTrips(res.data))
      .catch(err => console.error('Failed to load trips:', err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchTrips()

    // Real-time updates via SSE
    const url = api.defaults.baseURL + '/trips/live-updates'
    const eventSource = new EventSource(url)
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'trip_update') {
          setTrips(prev =>
            prev.map(t =>
              t.trip_id === data.trip.trip_id ? { ...t, ...data.trip } : t
            )
          )
        }
        if (data.type === 'location_update') {
          setTrips(prev =>
            prev.map(t =>
              t.trip_id === data.trip_id ? { ...t, current_location: data.current_location } : t
            )
          )
        }
      } catch (e) { console.error('SSE error', e) }
    }
    return () => eventSource.close()
  }, [vehicle.vehicle_id])

  const getStatusStyle = (status) => ({
    scheduled:   { background: '#dbeafe', color: '#1e40af' },
    in_progress: { background: '#fef3c7', color: '#92400e' },
    completed:   { background: '#dcfce7', color: '#166534' },
    cancelled:   { background: '#fee2e2', color: '#991b1b' },
    delayed:     { background: '#fef3c7', color: '#92400e' },
  }[status] || { background: '#f1f5f9', color: '#475569' })

  const formatDate = (d) => {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const upcomingCount = trips.filter(t => t.status === 'scheduled' || t.status === 'in_progress').length

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '14px', padding: '2rem',
        width: '92%', maxWidth: '820px', maxHeight: '88vh', overflowY: 'auto',
        boxShadow: '0 24px 80px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: 0, color: '#1e293b', fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CalendarDays size={20} /> Trips for Vehicle</h2>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
              <strong>{vehicle.registration_number}</strong> — {vehicle.model} &nbsp;·&nbsp;
              <span style={{ color: upcomingCount > 0 ? '#16a34a' : '#94a3b8', fontWeight: '600' }}>
                {upcomingCount} active/upcoming
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9', border: 'none', borderRadius: '8px',
              padding: '8px 16px', cursor: 'pointer', fontWeight: '600', color: '#475569', fontSize: '0.875rem',
              display: 'inline-flex', alignItems: 'center', gap: '0.35rem'
            }}
          >
            <X size={15} /> Close
          </button>
        </div>

        {/* Live indicator */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          marginBottom: '1rem', fontSize: '0.8rem', color: '#16a34a', fontWeight: '600'
        }}>
          <span style={{
            width: '8px', height: '8px', borderRadius: '50%', background: '#16a34a',
            display: 'inline-block', animation: 'pulse 1.5s infinite'
          }} />
          Live — updates reflect manager edits instantly
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Loading trips...</div>
        ) : trips.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '2.5rem', background: '#f8fafc',
            borderRadius: '10px', color: '#64748b'
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem', color: '#94a3b8' }}><Bus size={40} /></div>
            <p style={{ margin: 0 }}>No trips found for this vehicle.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                  {['Date', 'Time', 'Route', 'Driver', 'Passengers', 'Status', 'Location'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#475569', fontWeight: '600', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {trips.map(trip => (
                  <tr key={trip.trip_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>{formatDate(trip.trip_date)}</td>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      {trip.trip_time ? String(trip.trip_time).substring(0, 5) : '—'}
                    </td>
                    <td style={{ padding: '10px 12px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {trip.route}
                    </td>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      {trip.driver_name || <span style={{ color: '#94a3b8' }}>Unassigned</span>}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      {trip.expected_passenger_count || '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{
                        ...getStatusStyle(trip.status),
                        padding: '3px 10px', borderRadius: '20px',
                        fontSize: '0.78rem', fontWeight: '600', textTransform: 'capitalize',
                        whiteSpace: 'nowrap'
                      }}>
                        {trip.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {trip.current_location
                        ? <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '12px', fontSize: '0.78rem' }}>{trip.current_location}</span>
                        : <span style={{ color: '#94a3b8' }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
    </div>
  )
}
// ─────────────────────────────────────────────────────────────────────────────

const FuelHistoryModal = ({ vehicle, onClose }) => {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  const fetchLogs = () => {
    setLoading(true)
    api.get(`/fuel/logs/vehicle/${vehicle.vehicle_id}`)
      .then(res => setLogs(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchLogs()
  }, [vehicle.vehicle_id])

  const handleStatusUpdate = async (logId, status) => {
    try {
      await api.patch(`/fuel/logs/${logId}/approve`, { status })
      fetchLogs()
    } catch (error) {
      alert(error.response?.data?.error || `Failed to update record status`)
    }
  }

  const getEfficiencyColor = (kml) => {
    if (!kml) return '#64748b'
    if (kml >= 12) return '#16a34a'
    if (kml >= 8) return '#d97706'
    return '#dc2626'
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '12px', padding: '2rem',
        width: '90%', maxWidth: '800px', maxHeight: '85vh', overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: 0, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Fuel size={20} /> Fuel History</h2>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
              {vehicle.registration_number} — {vehicle.model}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Link
              to="/fuel"
              onClick={onClose}
              style={{
                backgroundColor: '#3b82f6', color: '#fff', padding: '8px 16px',
                borderRadius: '8px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600'
              }}
            >
              + Add Fuel Log
            </Link>
            <button
              onClick={onClose}
              style={{
                background: '#f1f5f9', border: 'none', borderRadius: '8px',
                padding: '8px 16px', cursor: 'pointer', fontWeight: '600', color: '#475569',
                display: 'inline-flex', alignItems: 'center', gap: '0.35rem'
              }}
            >
              <X size={15} /> Close
            </button>
          </div>
        </div>

        {loading ? <LoadingSpinner /> : logs.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '2rem',
            backgroundColor: '#f8fafc', borderRadius: '8px', color: '#64748b'
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 8px', color: '#64748b' }}><Fuel size={28} /></div>
            <p>No fuel logs found for this vehicle.</p>
            <Link to="/fuel" onClick={onClose} style={{ color: '#3b82f6', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              Record the first fuel log <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {/* Summary Banner */}
            {logs.filter(l => l.efficiency_kml).length > 0 && (() => {
              const withEff = logs.filter(l => l.efficiency_kml)
              const avg = withEff.reduce((s, l) => s + parseFloat(l.efficiency_kml), 0) / withEff.length
              const best = Math.max(...withEff.map(l => parseFloat(l.efficiency_kml)))
              return (
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem',
                  marginBottom: '1.5rem'
                }}>
                  {[
                    { label: 'Average Efficiency', value: `${avg.toFixed(2)} km/L`, icon: <BarChart3 size={22} color="#0369a1" /> },
                    { label: 'Best Fill-up', value: `${best.toFixed(2)} km/L`, icon: <Trophy size={22} color="#0369a1" /> },
                    { label: 'Total Fill-ups', value: logs.length, icon: <Hash size={22} color="#0369a1" /> }
                  ].map(stat => (
                    <div key={stat.label} style={{
                      backgroundColor: '#f0f9ff', borderRadius: '8px', padding: '1rem', textAlign: 'center'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.25rem' }}>{stat.icon}</div>
                      <div style={{ fontWeight: '700', fontSize: '1.1rem', color: '#0369a1' }}>{stat.value}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{stat.label}</div>
                    </div>
                  ))}
                </div>
              )
            })()}

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                    {['Date', 'Mileage (km)', 'Liters', 'Cost (ETB)', 'Efficiency', 'Created By', 'Approved By', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', color: '#475569', fontWeight: '600' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.fuel_log_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                        {new Date(log.log_date).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                        {Number(log.mileage).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                        {Number(log.liters).toFixed(2)} L
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                        ETB {Number(log.cost_etb).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {log.efficiency_kml ? (
                          <span style={{
                            fontWeight: '700', fontSize: '1rem',
                            color: getEfficiencyColor(parseFloat(log.efficiency_kml))
                          }}>
                            {Number(log.efficiency_kml).toFixed(2)} km/L
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.85rem', color: '#475569' }}>
                        {log.creator_name || 'System'}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.85rem', color: '#475569' }}>
                        {log.approver_name || '—'}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.9rem' }}>
                        <span className={`badge ${log.status === 'approved' ? 'badge-success' : log.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`} style={{ textTransform: 'capitalize' }}>
                          {log.status === 'rejected' ? 'Rejected/Canceled' : (log.status || 'pending')}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {(log.status === 'pending' || !log.status) && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              className="btn btn-primary"
                              style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                              onClick={() => handleStatusUpdate(log.fuel_log_id, 'approved')}
                              disabled={user?.user_id === log.created_by}
                              title={user?.user_id === log.created_by ? "You cannot approve your own record" : "Approve record"}
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-outline"
                              style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#ef4444' }}
                              onClick={() => handleStatusUpdate(log.fuel_log_id, 'rejected')}
                              disabled={user?.user_id === log.created_by}
                              title={user?.user_id === log.created_by ? "You cannot reject your own record" : "Reject/Cancel record"}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const VehicleList = () => {
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [tripsVehicle, setTripsVehicle] = useState(null)
  const { user } = useAuth()
  const isManager = user?.role_name === 'transport_manager'
  const isFleetOfficer = user?.role_name === 'fleet_officer'

  useEffect(() => {
    fetchVehicles()
  }, [])

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles')
      setVehicles(response.data)
    } catch (error) {
      console.error('Failed to fetch vehicles:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusClass = (status) => {
    const classes = {
      active: 'badge-success',
      maintenance: 'badge-warning',
      retired: 'badge-danger'
    }
    return classes[status] || 'badge-info'
  }

  const updateStatus = async (id, status) => {
    const vehicle = vehicles.find(v => v.vehicle_id === id)
    if (vehicle) {
      try {
        await api.put(`/vehicles/${id}`, { ...vehicle, status })
        fetchVehicles()
      } catch (error) {
        alert('Failed to update vehicle status')
      }
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Car size={22} /> Vehicle Fleet Management</h2>
          {isFleetOfficer && (
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link to="/fuel" className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><Fuel size={16} /> Add Fuel Log</Link>
              <Link to="/vehicles/new" className="btn btn-primary">+ Add New Vehicle</Link>
            </div>
          )}
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Registration</th>
              <th>Model</th>
              <th>Capacity</th>
              <th>Fuel Type</th>
              <th>Status</th>
              <th>Mileage (km)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((vehicle) => (
              <tr key={vehicle.vehicle_id}>
                <td><strong>{vehicle.registration_number}</strong></td>
                <td>{vehicle.model}</td>
                <td>{vehicle.capacity}</td>
                <td style={{ textTransform: 'capitalize' }}>{vehicle.fuel_type}</td>
                <td>
                  <span className={`badge ${getStatusClass(vehicle.status)}`}>
                    {vehicle.status}
                  </span>
                </td>
                <td>{Number(vehicle.current_mileage).toLocaleString()} km</td>
                <td style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '0.8rem', color: '#7c3aed', borderColor: '#7c3aed', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => setTripsVehicle(vehicle)}
                    title="View trips assigned to this vehicle"
                  >
                    <CalendarDays size={14} /> Trips
                  </button>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => setSelectedVehicle(vehicle)}
                    title="View fuel logs and efficiency"
                  >
                    <Fuel size={14} /> Fuel History
                  </button>
                  {isManager && (
                    <Link
                      to="/documents"
                      state={{ vehicleId: vehicle.vehicle_id }}
                      className="btn btn-outline"
                      style={{ padding: '4px 10px', fontSize: '0.8rem', color: '#8b5cf6', borderColor: '#8b5cf6', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="View documents"
                    >
                      <FileText size={14} /> Documents
                    </Link>
                  )}
                  {isFleetOfficer && (
                    <select
                      className="form-select"
                      value={vehicle.status}
                      onChange={(e) => updateStatus(vehicle.vehicle_id, e.target.value)}
                      style={{ width: '120px', fontSize: '0.8rem', padding: '4px 8px' }}
                    >
                      <option value="active">Active</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="retired">Retired</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
            {vehicles.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                  No vehicles found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedVehicle && (
        <FuelHistoryModal
          vehicle={selectedVehicle}
          onClose={() => setSelectedVehicle(null)}
        />
      )}

      {tripsVehicle && (
        <TripsForVehicleModal
          vehicle={tripsVehicle}
          onClose={() => setTripsVehicle(null)}
        />
      )}
    </div>
  )
}

export default VehicleList