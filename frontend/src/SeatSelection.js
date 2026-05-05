// ==========================================
//  pages/SeatSelection.js
//  Aircraft-style seat map.
//  Booked=red, available=white, selected=blue.
//  Sidebar shows booking summary.
// ==========================================

import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { fetchSeatMap } from './api';
import { formatTime, formatPrice, airlineColor } from './helpers';
import './SeatSelection.css';

export default function SeatSelection() {
  const { scheduleId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { flight, searchParams } = location.state || {};

  const [seatData, setSeatData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]);

  const maxPassengers = searchParams?.passengers || 1;

  useEffect(() => {
    if (!flight) { navigate('/'); return; }
    async function load() {
      try {
        const data = await fetchSeatMap(scheduleId);
        setSeatData(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [scheduleId]);

  function toggleSeat(seat) {
    if (seatData.booked.includes(seat)) return; // already booked
    setSelectedSeats(prev => {
      if (prev.includes(seat)) return prev.filter(s => s !== seat);
      if (prev.length >= maxPassengers) return prev; // limit reached
      return [...prev, seat];
    });
  }

  function getSeatClass(seat) {
    if (seatData.booked.includes(seat)) return 'seat booked';
    if (selectedSeats.includes(seat)) return 'seat selected';
    return 'seat available';
  }

  function handleContinue() {
    if (selectedSeats.length !== maxPassengers) return;
    navigate('/passenger-details', {
      state: { flight, selectedSeats, searchParams, scheduleId: parseInt(scheduleId) },
    });
  }

  // Build rows from available seats
  function buildSeatGrid() {
    if (!seatData) return [];
    const allSeats = [...seatData.booked, ...seatData.available].sort();
    // Group by row letter
    const rowMap = {};
    allSeats.forEach(s => {
      const row = s[0];
      if (!rowMap[row]) rowMap[row] = [];
      rowMap[row].push(s);
    });
    return Object.entries(rowMap).map(([row, seats]) => ({
      row,
      seats: seats.sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))),
    }));
  }

  const grid = buildSeatGrid();
  const airlineCol = flight ? airlineColor(flight.airline) : '#1a6fff';

  return (
    <div className="page-wrapper page-fade">
      <div className="container ss-container">
        <div className="ss-header">
          <button className="btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <div className="ss-flight-info">
            <span className="ss-airline" style={{color: airlineCol}}>{flight?.airline}</span>
            <span className="ss-fn">{flight?.flight || flight?.flight_number}</span>
            <span className="ss-route">
              {flight?.source} → {flight?.destination}
            </span>
            <span className="ss-time">
              {formatTime(flight?.departure)} – {formatTime(flight?.arrival)}
            </span>
          </div>
        </div>

        <div className="ss-layout">
          {/* Seat Map */}
          <div className="ss-map-wrapper">
            <div className="plane-nose">✈ Cockpit</div>

            {/* Legend */}
            <div className="seat-legend">
              <div className="legend-item">
                <div className="seat-demo seat-demo-available" />
                <span>Available</span>
              </div>
              <div className="legend-item">
                <div className="seat-demo seat-demo-booked" />
                <span>Booked</span>
              </div>
              <div className="legend-item">
                <div className="seat-demo seat-demo-selected" />
                <span>Your Selection</span>
              </div>
            </div>

            {loading ? (
              <div className="loading-center"><div className="spinner" /><p>Loading seat map...</p></div>
            ) : error ? (
              <div className="empty-state"><div className="empty-icon">⚠️</div><p>{error}</p></div>
            ) : (
              <div className="seat-cabin">
                {/* Column headers */}
                <div className="seat-row seat-header-row">
                  <div className="seat-row-label" />
                  <div className="seat-col-group">
                    {[1,2,3].map(n => (
                      <div key={n} className="seat-col-header">{n}</div>
                    ))}
                  </div>
                  <div className="seat-aisle" />
                  <div className="seat-col-group">
                    {[4,5,6].map(n => (
                      <div key={n} className="seat-col-header">{n}</div>
                    ))}
                  </div>
                </div>

                {grid.map(({ row, seats }) => (
                  <div key={row} className="seat-row">
                    <div className="seat-row-label">{row}</div>
                    <div className="seat-col-group">
                      {seats.slice(0,3).map(seat => (
                        <button
                          key={seat}
                          className={getSeatClass(seat)}
                          onClick={() => toggleSeat(seat)}
                          title={seat}
                          disabled={seatData.booked.includes(seat)}
                        >
                          {selectedSeats.includes(seat) ? '✓' : seat.slice(1)}
                        </button>
                      ))}
                    </div>
                    <div className="seat-aisle"><span>{row}</span></div>
                    <div className="seat-col-group">
                      {seats.slice(3).map(seat => (
                        <button
                          key={seat}
                          className={getSeatClass(seat)}
                          onClick={() => toggleSeat(seat)}
                          title={seat}
                          disabled={seatData.booked.includes(seat)}
                        >
                          {selectedSeats.includes(seat) ? '✓' : seat.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="plane-tail">Tail</div>
          </div>

          {/* Booking Sidebar */}
          <div className="ss-sidebar">
            <div className="ss-summary">
              <h3 className="ss-summary-title">Booking Summary</h3>

              <div className="ss-summary-row">
                <span>Passengers</span>
                <span>{selectedSeats.length} / {maxPassengers}</span>
              </div>

              <div className="ss-selected-seats">
                {Array.from({length: maxPassengers}).map((_, i) => (
                  <div key={i} className={`ss-seat-slot ${selectedSeats[i] ? 'filled' : ''}`}>
                    <span className="ss-seat-icon">💺</span>
                    <span>{selectedSeats[i] || `Passenger ${i+1}`}</span>
                  </div>
                ))}
              </div>

              <div className="divider" />

              <div className="ss-summary-row">
                <span>Price per seat</span>
                <span>{formatPrice(flight?.price || 0)}</span>
              </div>
              <div className="ss-summary-row ss-summary-total">
                <span>Total</span>
                <span className="ss-total-price">
                  {formatPrice((flight?.price || 0) * selectedSeats.length)}
                </span>
              </div>

              {selectedSeats.length < maxPassengers && (
                <p className="ss-hint">
                  Select {maxPassengers - selectedSeats.length} more seat{maxPassengers - selectedSeats.length > 1 ? 's' : ''} to continue
                </p>
              )}

              <button
                className="btn-primary"
                style={{width:'100%', marginTop:16, justifyContent:'center'}}
                onClick={handleContinue}
                disabled={selectedSeats.length !== maxPassengers}
              >
                Continue to Passenger Details →
              </button>
            </div>

            {seatData && (
              <div className="ss-avail-info">
                <span>{seatData.available_count} seats available</span>
                <span>{seatData.booked_count} booked</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
