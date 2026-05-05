// ==========================================
//  pages/BookingConfirmation.js
//  Boarding-pass-style confirmation screen.
//  Shows booking ID, passengers, flight, amount.
// ==========================================

import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { formatTime, formatDate, formatPrice, airlineColor, airlineInitials } from './helpers';
import './BookingConfirmation.css';

export default function BookingConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const ticketRef = useRef(null);
  const { bookingId, result, flight } = location.state || {};

  useEffect(() => {
    // Confetti-style celebration (CSS animation)
    if (!bookingId) navigate('/');
  }, []);

  if (!bookingId) return null;

  const airlineCol = airlineColor(flight?.airline || '');

  function handlePrint() {
    window.print();
  }

  return (
    <div className="page-wrapper page-fade">
      <div className="container conf-container">
        {/* Success Banner */}
        <div className="conf-success-banner">
          <div className="conf-check">✓</div>
          <div>
            <h2 className="conf-success-title">Booking Confirmed!</h2>
            <p className="conf-success-sub">
              Your booking has been confirmed and payment received.
            </p>
          </div>
        </div>

        {/* Boarding Pass Card */}
        <div className="boarding-pass" ref={ticketRef}>
          {/* Left panel */}
          <div className="bp-left">
            <div className="bp-airline-row">
              <div className="bp-airline-logo" style={{background: airlineCol + '20', color: airlineCol}}>
                {airlineInitials(flight?.airline)}
              </div>
              <div>
                <div className="bp-airline-name">{flight?.airline}</div>
                <div className="bp-flight-num">{flight?.flight || flight?.flight_number}</div>
              </div>
              <span className="badge badge-success bp-status">Confirmed</span>
            </div>

            <div className="bp-route-row">
              <div className="bp-city-block">
                <div className="bp-city">{flight?.source}</div>
                <div className="bp-time">{formatTime(flight?.departure)}</div>
              </div>
              <div className="bp-route-line">
                <div className="bp-rl-dot" />
                <div className="bp-rl-track" />
                <span className="bp-rl-plane">✈</span>
                <div className="bp-rl-track" />
                <div className="bp-rl-dot" />
              </div>
              <div className="bp-city-block bp-city-right">
                <div className="bp-city">{flight?.destination}</div>
                <div className="bp-time">{formatTime(flight?.arrival)}</div>
              </div>
            </div>

            <div className="bp-meta-row">
              <div className="bp-meta-item">
                <div className="bp-meta-label">Booking ID</div>
                <div className="bp-meta-value">#{bookingId}</div>
              </div>
              <div className="bp-meta-item">
                <div className="bp-meta-label">Passengers</div>
                <div className="bp-meta-value">{result?.passengers_booked}</div>
              </div>
              <div className="bp-meta-item">
                <div className="bp-meta-label">Total Amount</div>
                <div className="bp-meta-value">{formatPrice(result?.total_amount || 0)}</div>
              </div>
              <div className="bp-meta-item">
                <div className="bp-meta-label">Payment</div>
                <div className="bp-meta-value">
                  <span className="badge badge-success">{result?.payment_status}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="bp-perforated">
            <div className="bp-perf-circle bp-perf-top" />
            <div className="bp-perf-line" />
            <div className="bp-perf-circle bp-perf-bottom" />
          </div>

          {/* Right stub */}
          <div className="bp-stub">
            <div className="bp-stub-label">BOARDING PASS</div>
            <div className="bp-stub-id">#{bookingId}</div>
            <div className="bp-stub-barcode">
              {Array.from({length:20}).map((_,i) => (
                <div key={i} className="barcode-bar" style={{height: 16 + Math.random()*24}} />
              ))}
            </div>
            <div className="bp-stub-status">✓ CONFIRMED</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="conf-actions">
          <button className="btn-secondary" onClick={handlePrint}>
            🖨️ Print Ticket
          </button>
          <button className="btn-secondary" onClick={() => navigate('/my-bookings')}>
            View My Bookings
          </button>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Book Another Flight →
          </button>
        </div>

        {/* Important Info */}
        <div className="conf-info-cards">
          <div className="conf-info-item">
            <div className="conf-info-icon">📧</div>
            <div>
              <div className="conf-info-title">E-Ticket Sent</div>
              <div className="conf-info-text">Check passengers' email for boarding details</div>
            </div>
          </div>
          <div className="conf-info-item">
            <div className="conf-info-icon">🕐</div>
            <div>
              <div className="conf-info-title">Check-in Opens</div>
              <div className="conf-info-text">48 hours before departure</div>
            </div>
          </div>
          <div className="conf-info-item">
            <div className="conf-info-icon">🧳</div>
            <div>
              <div className="conf-info-title">Baggage Allowance</div>
              <div className="conf-info-text">15 kg cabin + 23 kg check-in</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
