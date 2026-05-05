// ==========================================
//  pages/PassengerDetails.js
//  Dynamic form for each selected passenger.
//  Validates and passes data to booking.
// ==========================================

import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createBooking } from './api';
import { formatTime, formatPrice, airlineColor } from './helpers';
import { useToast } from './ToastContext';
import './PassengerDetails.css';

export default function PassengerDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { flight, selectedSeats, searchParams, scheduleId } = location.state || {};

  // Initialize one form entry per selected seat
  const [passengers, setPassengers] = useState(
    (selectedSeats || []).map((seat, i) => ({
      seat,
      name: '',
      email: '',
      phone: '',
    }))
  );
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  function updatePassenger(index, field, value) {
    setPassengers(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
    // Clear error on change
    setErrors(prev => ({ ...prev, [`${index}_${field}`]: '' }));
  }

  function validate() {
    const errs = {};
    passengers.forEach((p, i) => {
      if (!p.name.trim()) errs[`${i}_name`] = 'Name is required';
      if (!p.email.trim()) errs[`${i}_email`] = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(p.email)) errs[`${i}_email`] = 'Invalid email';
      if (p.phone && !/^\d{10}$/.test(p.phone.replace(/\D/,''))) errs[`${i}_phone`] = 'Enter 10-digit number';
    });
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      addToast('Please fix the errors before continuing.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createBooking(scheduleId, passengers);
      addToast('Booking successful! 🎉', 'success');
      navigate('/confirmation', {
        state: { bookingId: result.booking_id, result, flight },
      });
    } catch (err) {
      addToast(err.message || 'Booking failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!flight || !selectedSeats) {
    return (
      <div className="page-wrapper page-fade">
        <div className="container loading-center">
          <p>Invalid state — please start from flight search.</p>
          <button className="btn-primary" onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div>
    );
  }

  const airlineCol = airlineColor(flight.airline);
  const total = (flight.price || 0) * passengers.length;

  return (
    <div className="page-wrapper page-fade">
      <div className="container pd-container">
        <div className="pd-header">
          <button className="btn-secondary" onClick={() => navigate(-1)}>← Back to Seats</button>
          <h1 className="section-title">Passenger Details</h1>
        </div>

        <div className="pd-layout">
          {/* Forms */}
          <form onSubmit={handleSubmit} className="pd-forms">
            {passengers.map((p, i) => (
              <div key={i} className="pd-passenger-card">
                <div className="pd-passenger-header">
                  <div className="pd-passenger-num" style={{background: airlineCol + '22', color: airlineCol}}>
                    {i + 1}
                  </div>
                  <div>
                    <div className="pd-passenger-title">Passenger {i + 1}</div>
                    <div className="pd-seat-badge">Seat: <strong>{p.seat}</strong></div>
                  </div>
                </div>

                <div className="pd-form-grid">
                  <div className="form-group" style={{gridColumn:'1/-1'}}>
                    <label className="form-label">Full Name *</label>
                    <input
                      className={`form-input ${errors[`${i}_name`] ? 'input-error' : ''}`}
                      placeholder="As per government ID"
                      value={p.name}
                      onChange={e => updatePassenger(i, 'name', e.target.value)}
                    />
                    {errors[`${i}_name`] && <span className="field-error">{errors[`${i}_name`]}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input
                      className={`form-input ${errors[`${i}_email`] ? 'input-error' : ''}`}
                      type="email"
                      placeholder="name@example.com"
                      value={p.email}
                      onChange={e => updatePassenger(i, 'email', e.target.value)}
                    />
                    {errors[`${i}_email`] && <span className="field-error">{errors[`${i}_email`]}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      className={`form-input ${errors[`${i}_phone`] ? 'input-error' : ''}`}
                      placeholder="+91 XXXXX XXXXX"
                      value={p.phone}
                      onChange={e => updatePassenger(i, 'phone', e.target.value)}
                    />
                    {errors[`${i}_phone`] && <span className="field-error">{errors[`${i}_phone`]}</span>}
                  </div>
                </div>
              </div>
            ))}

            {/* Submit */}
            <div className="pd-submit">
              <div className="pd-total">
                <span>Total Amount:</span>
                <span className="pd-total-value">{formatPrice(total)}</span>
              </div>
              <button type="submit" className="btn-primary pd-submit-btn" disabled={submitting}>
                {submitting ? (
                  <><span className="spinner" style={{width:18,height:18,borderWidth:2}} /> Processing...</>
                ) : (
                  'Confirm Booking →'
                )}
              </button>
            </div>
          </form>

          {/* Flight Summary Sidebar */}
          <div className="pd-sidebar">
            <div className="pd-flight-summary">
              <div className="pd-summary-airline" style={{color: airlineCol}}>
                {flight.airline}
              </div>
              <div className="pd-summary-flight">{flight.flight || flight.flight_number}</div>
              <div className="divider" />
              <div className="pd-summary-row">
                <span>From</span><strong>{flight.source}</strong>
              </div>
              <div className="pd-summary-row">
                <span>To</span><strong>{flight.destination}</strong>
              </div>
              <div className="pd-summary-row">
                <span>Departure</span><strong>{formatTime(flight.departure)}</strong>
              </div>
              <div className="pd-summary-row">
                <span>Arrival</span><strong>{formatTime(flight.arrival)}</strong>
              </div>
              <div className="divider" />
              <div className="pd-summary-row">
                <span>Seats</span>
                <div className="pd-seats-list">
                  {selectedSeats.map(s => (
                    <span key={s} className="badge badge-blue">{s}</span>
                  ))}
                </div>
              </div>
              <div className="pd-summary-row">
                <span>Passengers</span><strong>{passengers.length}</strong>
              </div>
              <div className="pd-summary-row pd-summary-row-total">
                <span>Total</span>
                <strong className="pd-summary-total">{formatPrice(total)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
