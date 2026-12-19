import React, { useState, useCallback } from 'react'
import { BarChart3, TrendingUp, DollarSign, UserCheck, Bus, Fuel, Wrench, Star, ClipboardList } from 'lucide-react'
import api from '../../services/api'
import styles from '../../styles/AdminDashboard.module.css'

const getDefaultDateRange = () => {
  const now = new Date()
  const year = now.getFullYear()
  const end = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const start = `${year}-01-01`
  return { start_date: start, end_date: end }
}

const formatCurrency = (val) => {
  const num = Number(val || 0)
  return `ETB ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const AdminReports = () => {
  const [dateRange, setDateRange] = useState(getDefaultDateRange)
  const [operationalReport, setOperationalReport] = useState(null)
  const [financialReport, setFinancialReport] = useState(null)
  const [driverReport, setDriverReport] = useState(null)
  const [vehicleReport, setVehicleReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('operational')

  const handleChange = (e) => {
    setDateRange(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
    setError('')
  }

  const validateDates = () => {
    if (!dateRange.start_date || !dateRange.end_date) {
      setError('Please select both a start date and an end date.')
      return false
    }
    if (new Date(dateRange.start_date) > new Date(dateRange.end_date)) {
      setError('Start date must be on or before the end date.')
      return false
    }
    return true
  }

  const fetchReport = useCallback(async (tab) => {
    if (!validateDates()) return

    setLoading(true)
    setError('')
    const params = {
      start_date: dateRange.start_date,
      end_date: dateRange.end_date
    }

    try {
      if (tab === 'operational') {
        const res = await api.get('/reports/operational', { params })
        setOperationalReport(res.data)
      } else if (tab === 'financial') {
        const res = await api.get('/reports/financial', { params })
        setFinancialReport(res.data)
      } else if (tab === 'driver') {
        const res = await api.get('/reports/drivers', { params })
        setDriverReport(Array.isArray(res.data) ? res.data : [])
      } else if (tab === 'vehicle') {
        const res = await api.get('/reports/vehicles', { params })
        setVehicleReport(Array.isArray(res.data) ? res.data : [])
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || `Failed to generate ${tab} report.`
      setError(typeof msg === 'string' ? msg : `Failed to generate ${tab} report.`)
    } finally {
      setLoading(false)
    }
  }, [dateRange])

  const handleGenerate = () => fetchReport(activeTab)

  const handleTabClick = (tab) => {
    setActiveTab(tab)
    setError('')
  }

  const exportToCSV = (rows, filename) => {
    if (!rows || rows.length === 0) {
      setError('No data available to export.')
      return
    }
    const headers = Object.keys(rows[0])
    const csvCell = (val) => {
      if (val === null || val === undefined) return '""'
      const str = String(val).replace(/"/g, '""')
      return `"${str}"`
    }
    const csvContent = [
      headers.map(csvCell).join(','),
      ...rows.map(row => headers.map(h => csvCell(row[h])).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}_${dateRange.start_date}_to_${dateRange.end_date}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const hasActiveReport =
    (activeTab === 'operational' && operationalReport) ||
    (activeTab === 'financial' && financialReport) ||
    (activeTab === 'driver' && driverReport) ||
    (activeTab === 'vehicle' && vehicleReport)

  return (
    <div className={styles.adminContainer}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><BarChart3 size={22} /> University Administration Reports</h2>
            <p>Monitor transport operations, finances, driver performance, and vehicle utilization</p>
          </div>
        </div>

        <div className={styles.filtersGrid}>
          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="report-start-date">Start Date</label>
            <input
              id="report-start-date"
              type="date"
              name="start_date"
              className={styles.formInput}
              value={dateRange.start_date}
              onChange={handleChange}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="report-end-date">End Date</label>
            <input
              id="report-end-date"
              type="date"
              name="end_date"
              className={styles.formInput}
              value={dateRange.end_date}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={activeTab === 'operational' ? styles.btnPrimary : styles.btnOutline}
            onClick={() => handleTabClick('operational')}
          >
            <TrendingUp size={16} /> Operational Report
          </button>
          <button
            type="button"
            className={activeTab === 'financial' ? styles.btnPrimary : styles.btnOutline}
            onClick={() => handleTabClick('financial')}
          >
            <DollarSign size={16} /> Financial Report
          </button>
          <button
            type="button"
            className={activeTab === 'driver' ? styles.btnPrimary : styles.btnOutline}
            onClick={() => handleTabClick('driver')}
          >
            <UserCheck size={16} /> Driver Performance
          </button>
          <button
            type="button"
            className={activeTab === 'vehicle' ? styles.btnPrimary : styles.btnOutline}
            onClick={() => handleTabClick('vehicle')}
          >
            <Bus size={16} /> Vehicle Utilization
          </button>
        </div>

        {error && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            <span>{error}</span>
          </div>
        )}

        <div>
          <button type="button" className={styles.btnPrimary} onClick={handleGenerate} disabled={loading}>
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {loading && <div className={styles.loadingSpinner}>Generating report...</div>}

      {/* Operational Report */}
      {!loading && activeTab === 'operational' && operationalReport && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><TrendingUp size={18} /> Operational Report</h3>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                {operationalReport.period?.start_date || dateRange.start_date} to {operationalReport.period?.end_date || dateRange.end_date}
              </p>
            </div>
            <button
              type="button"
              className={styles.btnOutline}
              onClick={() => exportToCSV([
                { section: 'Summary', label: 'Total Trips', value: operationalReport.summary?.total_trips ?? 0 },
                { section: 'Summary', label: 'Completed Trips', value: operationalReport.summary?.completed_trips ?? 0 },
                { section: 'Summary', label: 'Scheduled Trips', value: operationalReport.summary?.scheduled_trips ?? 0 },
                { section: 'Summary', label: 'In Progress Trips', value: operationalReport.summary?.in_progress_trips ?? 0 },
                { section: 'Summary', label: 'Delayed Trips', value: operationalReport.summary?.delayed_trips ?? 0 },
                { section: 'Summary', label: 'Cancelled Trips', value: operationalReport.summary?.cancelled_trips ?? 0 },
                { section: 'Summary', label: 'Completion Rate (%)', value: operationalReport.summary?.completion_rate ?? 0 },
                ...(operationalReport.route_breakdown || []).map(r => ({
                  section: 'Route Breakdown',
                  label: r.route,
                  value: r.trip_count
                })),
                ...(operationalReport.daily_stats || []).map(d => ({
                  section: 'Daily Stats',
                  label: d.trip_date,
                  value: `${d.trips} total (${d.completed} completed)`
                }))
              ], 'operational_report')}
            >
              Export CSV
            </button>
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statCard} style={{ background: '#f0fdf4' }}>
              <h4>Total Trips</h4>
              <p style={{ color: '#065f46' }}>{Number(operationalReport.summary?.total_trips || 0)}</p>
            </div>
            <div className={styles.statCard} style={{ background: '#dbeafe' }}>
              <h4>Completed Trips</h4>
              <p style={{ color: '#1e40af' }}>{Number(operationalReport.summary?.completed_trips || 0)}</p>
            </div>
            <div className={styles.statCard} style={{ background: '#fef3c7' }}>
              <h4>Delayed Trips</h4>
              <p style={{ color: '#92400e' }}>{Number(operationalReport.summary?.delayed_trips || 0)}</p>
            </div>
            <div className={styles.statCard} style={{ background: '#ffedd5' }}>
              <h4>Cancelled Trips</h4>
              <p style={{ color: '#9a3412' }}>{Number(operationalReport.summary?.cancelled_trips || 0)}</p>
            </div>
            <div className={styles.statCard} style={{ background: '#f1f5f9' }}>
              <h4>Completion Rate</h4>
              <p style={{ color: '#0f172a' }}>{Number(operationalReport.summary?.completion_rate || 0)}%</p>
            </div>
          </div>

          <h4 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#1e293b' }}>Route Breakdown</h4>
          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Trip Count</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {(operationalReport.route_breakdown || []).map((route, index) => {
                  const total = Number(operationalReport.summary?.total_trips) || 1
                  const count = Number(route.trip_count) || 0
                  const percentage = ((count / total) * 100).toFixed(1)
                  return (
                    <tr key={index}>
                      <td>{route.route}</td>
                      <td>{count}</td>
                      <td>
                        <div className={styles.progressContainer}>
                          <div className={styles.progressBarTrack}>
                            <div className={styles.progressBarFill} style={{ width: `${percentage}%` }}></div>
                          </div>
                          <span style={{ fontSize: '0.85rem', fontWeight: '500', minWidth: '45px' }}>{percentage}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {(!operationalReport.route_breakdown || operationalReport.route_breakdown.length === 0) && (
                  <tr>
                    <td colSpan="3" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                      No trips recorded for this date range
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <h4 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#1e293b' }}>Daily Trip Activity</h4>
          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Total Trips</th>
                  <th>Completed</th>
                  <th>Delayed</th>
                  <th>Cancelled</th>
                </tr>
              </thead>
              <tbody>
                {(operationalReport.daily_stats || []).map((day, idx) => (
                  <tr key={idx}>
                    <td>{String(day.trip_date).split('T')[0]}</td>
                    <td>{Number(day.trips || 0)}</td>
                    <td>{Number(day.completed || 0)}</td>
                    <td>{Number(day.delayed || 0)}</td>
                    <td>{Number(day.cancelled || 0)}</td>
                  </tr>
                ))}
                {(!operationalReport.daily_stats || operationalReport.daily_stats.length === 0) && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                      No daily activity for this date range
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Financial Report */}
      {!loading && activeTab === 'financial' && financialReport && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><DollarSign size={18} /> Financial Report</h3>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                {financialReport.period?.start_date || dateRange.start_date} to {financialReport.period?.end_date || dateRange.end_date}
              </p>
            </div>
            <button
              type="button"
              className={styles.btnOutline}
              onClick={() => exportToCSV([
                {
                  category: 'Fuel Total',
                  count: Number(financialReport.fuel?.refill_count || 0),
                  liters: Number(financialReport.fuel?.total_liters || 0),
                  cost_etb: Number(financialReport.fuel?.total_fuel_cost || 0)
                },
                ...(financialReport.maintenance || []).map(m => ({
                  category: `Maintenance - ${m.type}`,
                  count: Number(m.total_maintenance_activities || 0),
                  liters: 0,
                  cost_etb: Number(m.total_maintenance_cost || 0)
                })),
                {
                  category: 'Grand Total',
                  count: '',
                  liters: Number(financialReport.fuel?.total_liters || 0),
                  cost_etb: Number(financialReport.total || 0)
                }
              ], 'financial_report')}
            >
              Export CSV
            </button>
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statCard} style={{ background: '#fef3c7' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Fuel size={16} /> Total Fuel Cost</h4>
              <p style={{ fontSize: '1.4rem', color: '#92400e' }}>{formatCurrency(financialReport.fuel?.total_fuel_cost)}</p>
              <div style={{ fontSize: '0.85rem', marginTop: '0.5rem', color: '#b45309' }}>
                {Number(financialReport.fuel?.total_liters || 0).toLocaleString()} L · Avg {formatCurrency(financialReport.fuel?.avg_cost_per_liter)}/L
              </div>
            </div>
            <div className={styles.statCard} style={{ background: '#e0e7ff' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Wrench size={16} /> Total Maintenance Cost</h4>
              <p style={{ fontSize: '1.4rem', color: '#3730a3' }}>
                {formatCurrency(
                  financialReport.maintenance_total ??
                  (financialReport.maintenance || []).reduce((sum, item) => sum + Number(item.total_maintenance_cost || 0), 0)
                )}
              </p>
              <div style={{ fontSize: '0.85rem', marginTop: '0.5rem', color: '#4338ca' }}>
                {(financialReport.maintenance || []).reduce((sum, item) => sum + Number(item.total_maintenance_activities || 0), 0)} activities
              </div>
            </div>
            <div className={styles.statCard} style={{ background: '#dcfce7' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><DollarSign size={16} /> Grand Total</h4>
              <p style={{ fontSize: '1.4rem', color: '#166534' }}>{formatCurrency(financialReport.total)}</p>
            </div>
          </div>

          <h4 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#1e293b' }}>Maintenance Cost Breakdown by Type</h4>
          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Maintenance Type</th>
                  <th>Activities</th>
                  <th>Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {(financialReport.maintenance || []).map((item, idx) => (
                  <tr key={idx}>
                    <td><strong>{item.type}</strong></td>
                    <td>{Number(item.total_maintenance_activities || 0)}</td>
                    <td>{formatCurrency(item.total_maintenance_cost)}</td>
                  </tr>
                ))}
                {(!financialReport.maintenance || financialReport.maintenance.length === 0) && (
                  <tr>
                    <td colSpan="3" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                      No maintenance costs recorded for this date range
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <h4 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#1e293b' }}>Cost Breakdown by Vehicle</h4>
          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Model</th>
                  <th>Fuel Cost</th>
                  <th>Maintenance Cost</th>
                  <th>Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {(financialReport.vehicle_costs || []).map((v, idx) => (
                  <tr key={idx}>
                    <td><strong>{v.registration_number}</strong></td>
                    <td>{v.model || '—'}</td>
                    <td>{formatCurrency(v.fuel_cost)}</td>
                    <td>{formatCurrency(v.maintenance_cost)}</td>
                    <td><strong>{formatCurrency(v.total_cost)}</strong></td>
                  </tr>
                ))}
                {(!financialReport.vehicle_costs || financialReport.vehicle_costs.length === 0) && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                      No vehicle cost data for this date range
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Driver Performance Report */}
      {!loading && activeTab === 'driver' && driverReport && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><UserCheck size={18} /> Driver Performance Report</h3>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                {dateRange.start_date} to {dateRange.end_date}
              </p>
            </div>
            <button type="button" className={styles.btnOutline} onClick={() => exportToCSV(driverReport, 'driver_performance')}>
              Export CSV
            </button>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Driver Name</th>
                  <th>Trips Completed</th>
                  <th>Total Hours</th>
                  <th>Reviews</th>
                  <th>Average Rating</th>
                  <th>Incidents</th>
                  <th>Performance</th>
                </tr>
              </thead>
              <tbody>
                {driverReport.map((driver, index) => {
                  const avg = Number(driver.avg_rating || 0)
                  const reviews = Number(driver.review_count || 0)
                  return (
                    <tr key={driver.driver_id || index}>
                      <td><strong>{driver.full_name}</strong></td>
                      <td>{Number(driver.trips_completed || 0)}</td>
                      <td>{Number(driver.total_hours || 0)} hrs</td>
                      <td>{reviews}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', verticalAlign: 'middle' }}>
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={15}
                              color={i < Math.round(avg) ? '#f59e0b' : '#cbd5e1'}
                              fill={i < Math.round(avg) ? '#f59e0b' : 'none'}
                            />
                          ))}
                        </span>
                        <span style={{ marginLeft: '0.5rem', color: '#64748b', fontSize: '0.9rem' }}>({avg.toFixed(1)})</span>
                      </td>
                      <td>{Number(driver.incident_count || 0)}</td>
                      <td>
                        {reviews === 0 || avg === 0 ? (
                          <span className={styles.badge} style={{ background: '#e2e8f0', color: '#475569' }}>No Ratings</span>
                        ) : avg >= 4 ? (
                          <span className={`${styles.badge} ${styles.badgeSuccess}`}>Excellent</span>
                        ) : avg >= 3 ? (
                          <span className={`${styles.badge} ${styles.badgeInfo}`}>Good</span>
                        ) : avg >= 2 ? (
                          <span className={`${styles.badge} ${styles.badgeWarning}`}>Needs Improvement</span>
                        ) : (
                          <span className={`${styles.badge} ${styles.badgeDanger}`}>Poor</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {driverReport.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      No driver data available for this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vehicle Utilization Report */}
      {!loading && activeTab === 'vehicle' && vehicleReport && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Bus size={18} /> Vehicle Utilization Report</h3>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                {dateRange.start_date} to {dateRange.end_date}
              </p>
            </div>
            <button type="button" className={styles.btnOutline} onClick={() => exportToCSV(vehicleReport, 'vehicle_utilization')}>
              Export CSV
            </button>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.modernTable}>
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Model</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Total Trips</th>
                  <th>Completed</th>
                  <th>Avg Occupancy</th>
                </tr>
              </thead>
              <tbody>
                {vehicleReport.map((v, idx) => {
                  const occ = Math.min(100, Math.max(0, Number(v.avg_occupancy || 0)))
                  return (
                    <tr key={v.vehicle_id || idx}>
                      <td><strong>{v.registration_number}</strong></td>
                      <td>{v.model}</td>
                      <td>{Number(v.capacity || 0)} seats</td>
                      <td>
                        <span className={`${styles.badge} ${v.status === 'active' ? styles.badgeSuccess : v.status === 'maintenance' ? styles.badgeWarning : styles.badgeDanger}`}>
                          {v.status}
                        </span>
                      </td>
                      <td>{Number(v.total_trips || 0)}</td>
                      <td>{Number(v.completed_trips || 0)}</td>
                      <td style={{ minWidth: '150px' }}>
                        <div className={styles.progressContainer}>
                          <div className={styles.progressBarTrack}>
                            <div className={styles.progressBarFill} style={{ width: `${occ}%` }}></div>
                          </div>
                          <span style={{ fontSize: '0.85rem', fontWeight: '500', minWidth: '48px' }}>
                            {Number(v.avg_occupancy || 0).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {vehicleReport.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      No vehicle utilization data available for this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!hasActiveReport && !loading && (
        <div className={styles.card}>
          <div className={`${styles.alert} ${styles.alertInfo}`}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><ClipboardList size={16} /> Instructions:</strong>
            <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <li>Select a date range and choose a report tab above</li>
              <li>Click <strong>Generate Report</strong> to load live data from the database</li>
              <li><strong>Operational Report:</strong> Trip statistics, route breakdown, and daily activity</li>
              <li><strong>Financial Report:</strong> Fuel & maintenance costs and per-vehicle cost breakdown</li>
              <li><strong>Driver Performance:</strong> Completed trips, hours, ratings, reviews, and incidents</li>
              <li><strong>Vehicle Utilization:</strong> Trip counts and average seat occupancy per vehicle</li>
              <li>Export any report to CSV using the <strong>Export CSV</strong> button</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminReports
