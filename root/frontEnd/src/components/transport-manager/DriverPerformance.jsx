import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import api from '../../services/api';

const DriverPerformance = () => {
  const [data, setData] = useState([]);
  const [allFeedback, setAllFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tripsRes, feedbackRes] = await Promise.all([
          api.get('/trips?status=completed'),
          api.get('/feedback')
        ]);
        const trips = Array.isArray(tripsRes.data) ? tripsRes.data : [];
        const feedback = Array.isArray(feedbackRes.data) ? feedbackRes.data : [];
        setAllFeedback(feedback);

        const driverMap = {};
        trips.forEach(trip => {
          const driver = trip.driver_name || 'Unknown';
          if (!driverMap[driver]) {
            driverMap[driver] = { trips: 0, ratingSum: 0, ratingCount: 0, latestComment: '' };
          }
          driverMap[driver].trips += 1;
        });

        feedback.forEach(fb => {
          const driver = fb.driver_name || 'Unknown';
          if (!driverMap[driver]) {
            driverMap[driver] = { trips: 0, ratingSum: 0, ratingCount: 0, latestComment: '' };
          }
          if (fb.rating) {
            driverMap[driver].ratingSum += Number(fb.rating);
            driverMap[driver].ratingCount += 1;
          }
          // feedback is ordered newest first, so keep the first non-empty comment
          if (fb.comment && !driverMap[driver].latestComment) {
            driverMap[driver].latestComment = fb.comment;
          }
        });

        const result = Object.entries(driverMap).map(([driver, info]) => ({
          driver,
          trips: info.trips,
          ratingCount: info.ratingCount,
          avgRating: info.ratingCount ? (info.ratingSum / info.ratingCount).toFixed(1) : '—',
          comment: info.latestComment || '—',
        }));
        setData(result);
      } catch (err) {
        console.error(err);
        setError('Failed to load driver performance');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="loading-spinner">Loading driver performance...</div>;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2>Driver Performance</h2>
        </div>
        <div className="table-responsive" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Driver</th>
                <th scope="col">Completed Trips</th>
                <th scope="col">Reviews</th>
                <th scope="col">Avg Rating</th>
                <th scope="col">Latest Comment</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr key={idx} className="fade-row">
                  <td>{row.driver}</td>
                  <td>{row.trips}</td>
                  <td>{row.ratingCount}</td>
                  <td>
                    <span aria-label={`Average Rating: ${row.avgRating} stars`} title={`${row.avgRating} stars`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {row.avgRating}{row.avgRating !== '—' && <Star size={14} fill="#ff9800" color="#ff9800" />}
                      {row.avgRating !== '—' && <span className="sr-only">({row.avgRating} stars)</span>}
                    </span>
                  </td>
                  <td>{row.comment}</td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>No performance data found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Recent Passenger Feedback ({allFeedback.length})</h3>
        </div>
        <div className="table-responsive" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Submitted By</th>
                <th>Role</th>
                <th>Route</th>
                <th>Driver</th>
                <th>Rating</th>
                <th>Comment</th>
              </tr>
            </thead>
            <tbody>
              {allFeedback.map((fb) => (
                <tr key={fb.feedback_id}>
                  <td>{fb.submitted_at ? String(fb.submitted_at).split('T')[0] : '—'}</td>
                  <td>{fb.submitted_by}</td>
                  <td style={{ textTransform: 'capitalize' }}>{String(fb.submitted_by_role || '').replace('_', ' ')}</td>
                  <td>{fb.route}</td>
                  <td>{fb.driver_name || 'TBA'}</td>
                  <td style={{ color: '#ff9800', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} size={14} fill={idx < fb.rating ? 'currentColor' : 'none'} color={idx < fb.rating ? '#ff9800' : '#cbd5e1'} />
                      ))}
                    </span>
                  </td>
                  <td>{fb.comment || '—'}</td>
                </tr>
              ))}
              {allFeedback.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center' }}>No feedback submitted yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DriverPerformance;
