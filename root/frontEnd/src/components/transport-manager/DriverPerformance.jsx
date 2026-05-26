import React, { useEffect, useState } from 'react';
import api from '../../services/api';

const DriverPerformance = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch completed trips with rating & comment
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/trips?status=completed');
        // Group by driver
        const trips = response.data;
        const driverMap = {};
        trips.forEach(trip => {
          const driver = trip.driver_name || 'Unknown';
          if (!driverMap[driver]) {
            driverMap[driver] = { trips: 0, ratingSum: 0, ratingCount: 0, latestComment: '' };
          }
          driverMap[driver].trips += 1;
          if (trip.rating) {
            driverMap[driver].ratingSum += Number(trip.rating);
            driverMap[driver].ratingCount += 1;
          }
          if (trip.comment) {
            driverMap[driver].latestComment = trip.comment; // last seen in loop is recent (assuming sorted)
          }
        });
        const result = Object.entries(driverMap).map(([driver, info]) => ({
          driver,
          trips: info.trips,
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
    <div className="card">
      <div className="card-header">
        <h2>Driver Performance</h2>
      </div>
      <div className="table-responsive" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Driver</th>
              <th scope="col">Trips</th>
              <th scope="col">Avg Rating</th>
              <th scope="col">Latest Comment</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx} className="fade-row">
                <td>{row.driver}</td>
                <td>{row.trips}</td>
                <td>
                  <span aria-label={`Average Rating: ${row.avgRating} stars`} title={`${row.avgRating} stars`}>
                    {row.avgRating}{row.avgRating !== '—' && '★'}
                    {row.avgRating !== '—' && <span className="sr-only">({row.avgRating} stars)</span>}
                  </span>
                </td>
                <td>{row.comment}</td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center' }}>No performance data found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DriverPerformance;
