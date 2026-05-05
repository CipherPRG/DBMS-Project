// ==========================================
//  components/FlightCard.js
//  Reusable flight result card.
//  Used on SearchResults and AllFlights pages.
// ==========================================

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatTime, calcDuration, formatPrice, airlineInitials, airlineColor } from './helpers';
import './FlightCard.css';

export default function FlightCard({ flight, searchParams }) {
  const navigate = useNavigate();
  const color = airlineColor(flight.airline);

  function handleSelect() {
    // Pass flight data + search context through navigation state
    navigate(`/seats/${flight.schedule_id}`, {
      state: { flight, searchParams },
    });
  }

  const duration = calcDuration(flight.departure, flight.arrival);
  const availPct = flight.total_seats
    ? (flight.available_seats / flight.total_seats) * 100
    : 100;
  const lowSeats = flight.available_seats <= 5;

  return (
    <div className="flight-card page-fade">
      {/* Airline Identity */}
      <div className="fc-airline">
        <div className="fc-airline-logo" style={{ background: color + '22', borderColor: color + '44' }}>
          <span style={{ color }}>{airlineInitials(flight.airline)}</span>
        </div>
        <div>
          <div className="fc-airline-name">{flight.airline}</div>
          <div className="fc-flight-num">{flight.flight || flight.flight_number}</div>
        </div>
      </div>

      {/* Route Timeline */}
      <div className="fc-route">
        <div className="fc-time-block">
          <div className="fc-time">{formatTime(flight.departure)}</div>
          <div className="fc-city">{flight.source}</div>
        </div>

        <div className="fc-timeline">
          <div className="fc-duration">{duration}</div>
          <div className="fc-line">
            <span className="fc-dot" />
            <span className="fc-track" />
            <span className="fc-plane">✈</span>
            <span className="fc-track" />
            <span className="fc-dot" />
          </div>
          <div className="fc-nonstop">Non-stop</div>
        </div>

        <div className="fc-time-block fc-time-block-right">
          <div className="fc-time">{formatTime(flight.arrival)}</div>
          <div className="fc-city">{flight.destination}</div>
        </div>
      </div>

      {/* Price + CTA */}
      <div className="fc-right">
        <div className="fc-price-block">
          <div className="fc-price">{formatPrice(flight.price)}</div>
          <div className="fc-per">per person</div>
        </div>
        <div className="fc-seats">
          {lowSeats ? (
            <span className="badge badge-warning">{flight.available_seats} seats left!</span>
          ) : (
            <span className="badge badge-success">{flight.available_seats} seats</span>
          )}
        </div>
        <button
          className="btn-primary fc-btn"
          onClick={handleSelect}
          disabled={flight.available_seats === 0}
        >
          {flight.available_seats === 0 ? 'Sold Out' : 'Select →'}
        </button>
      </div>
    </div>
  );
}
