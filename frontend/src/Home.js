// ==========================================
//  pages/Home.js
//  Landing page with hero, search form,
//  popular routes, airline cards, and promo.
// ==========================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchPopularRoutes, fetchAllFlights } from './api';
import { airlineColor, airlineInitials } from './helpers';
import Footer from './Footer';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    source: '', destination: '', date: '', passengers: 1
  });
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [airlines, setAirlines] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);

  // Fetch popular routes + extract unique airlines
  useEffect(() => {
    async function load() {
      try {
        const [routes, flights] = await Promise.all([
          fetchPopularRoutes(),
          fetchAllFlights(),
        ]);
        setPopularRoutes(routes.slice(0, 6));
        // Deduplicate airlines
        const seen = new Set();
        const uniqueAirlines = flights.filter(f => {
          if (seen.has(f.airline)) return false;
          seen.add(f.airline);
          return true;
        }).slice(0, 8);
        setAirlines(uniqueAirlines);
      } catch (e) {
        // Silently fail — these are enhancement features
      } finally {
        setLoadingRoutes(false);
      }
    }
    load();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    if (!form.source.trim() || !form.destination.trim()) return;
    navigate('/search', {
      state: {
        source: form.source.trim(),
        destination: form.destination.trim(),
        date: form.date,
        passengers: form.passengers,
      }
    });
  }

  function fillRoute(source, destination) {
    setForm(f => ({ ...f, source, destination }));
    window.scrollTo({ top: 240, behavior: 'smooth' });
  }

  return (
    <div className="home-page">
      {/* ---- HERO SECTION ---- */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
          <div className="hero-grid" />
        </div>

        <div className="hero-content container">
          <div className="hero-badge">✈ Book Your Journey</div>
          <h1 className="hero-title">
            Fly Anywhere,<br />
            <span className="hero-title-accent">Anytime.</span>
          </h1>
          <p className="hero-sub">
            Discover seamless booking, real-time availability, and premium comfort on every route.
          </p>

          {/* Search Form */}
          <form className="search-form" onSubmit={handleSearch}>
            <div className="search-row">
              <div className="search-field">
                <label className="search-label">
                  <span className="search-label-icon">📍</span> From
                </label>
                <input
                  className="search-input"
                  placeholder="City or Airport"
                  value={form.source}
                  onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
                  required
                />
              </div>

              <button
                type="button"
                className="swap-btn"
                onClick={() => setForm(f => ({ ...f, source: f.destination, destination: f.source }))}
                title="Swap"
              >⇌</button>

              <div className="search-field">
                <label className="search-label">
                  <span className="search-label-icon">🏁</span> To
                </label>
                <input
                  className="search-input"
                  placeholder="City or Airport"
                  value={form.destination}
                  onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
                  required
                />
              </div>

              <div className="search-field search-field-sm">
                <label className="search-label">
                  <span className="search-label-icon">📅</span> Date
                </label>
                <input
                  type="date"
                  className="search-input"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                />
              </div>

              <div className="search-field search-field-xs">
                <label className="search-label">
                  <span className="search-label-icon">👤</span> Passengers
                </label>
                <select
                  className="search-input"
                  value={form.passengers}
                  onChange={e => setForm(f => ({ ...f, passengers: parseInt(e.target.value) }))}
                >
                  {[1,2,3,4,5,6].map(n => (
                    <option key={n} value={n}>{n} {n === 1 ? 'Passenger' : 'Passengers'}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="search-btn">
                Search Flights
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ---- STATS STRIP ---- */}
      <section className="stats-strip">
        <div className="container stats-inner">
          {[
            { value: '200+', label: 'Destinations' },
            { value: '50+', label: 'Airlines' },
            { value: '10M+', label: 'Passengers Served' },
            { value: '99.8%', label: 'On-Time Performance' },
          ].map(s => (
            <div key={s.label} className="stat-item">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---- POPULAR ROUTES ---- */}
      <section className="section container">
        <div className="section-header">
          <div>
            <h2 className="section-title">Popular Routes</h2>
            <p className="section-subtitle">Most booked destinations by travellers</p>
          </div>
        </div>

        {loadingRoutes ? (
          <div className="routes-grid">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="route-card route-card-skeleton">
                <div className="skeleton-block" style={{height:18, width:'80%'}} />
                <div className="skeleton-block" style={{height:13, width:'50%', marginTop:8}} />
              </div>
            ))}
          </div>
        ) : popularRoutes.length > 0 ? (
          <div className="routes-grid">
            {popularRoutes.map((r, i) => (
              <div
                key={i}
                className="route-card"
                onClick={() => fillRoute(r.source, r.destination)}
              >
                <div className="route-card-inner">
                  <div className="route-cities">
                    <span className="route-city">{r.source}</span>
                    <span className="route-arrow">→</span>
                    <span className="route-city">{r.destination}</span>
                  </div>
                  <div className="route-meta">
                    <span className="badge badge-blue">{r.total_bookings} bookings</span>
                  </div>
                </div>
                <div className="route-hover-cta">Search →</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="routes-grid">
            {[
              {source:'Mumbai',destination:'Delhi'},{source:'Delhi',destination:'Bangalore'},
              {source:'Chennai',destination:'Hyderabad'},{source:'Kolkata',destination:'Pune'},
              {source:'Jaipur',destination:'Goa'},{source:'Ahmedabad',destination:'Kochi'},
            ].map((r, i) => (
              <div key={i} className="route-card" onClick={() => fillRoute(r.source, r.destination)}>
                <div className="route-card-inner">
                  <div className="route-cities">
                    <span className="route-city">{r.source}</span>
                    <span className="route-arrow">→</span>
                    <span className="route-city">{r.destination}</span>
                  </div>
                </div>
                <div className="route-hover-cta">Search →</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---- AIRLINES ---- */}
      {airlines.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Our Partner Airlines</h2>
              <p className="section-subtitle">Trusted carriers operating on SkyWave</p>
            </div>
          </div>
          <div className="airlines-grid">
            {airlines.map((f, i) => {
              const color = airlineColor(f.airline);
              return (
                <div key={i} className="airline-chip" style={{ borderColor: color + '33' }}>
                  <div className="airline-chip-logo" style={{ background: color + '18', color }}>
                    {airlineInitials(f.airline)}
                  </div>
                  <span className="airline-chip-name">{f.airline}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ---- PROMO SECTION ---- */}
      <section className="promo-section container">
        <div className="promo-card promo-card-left">
          <div className="promo-badge">New</div>
          <h3 className="promo-title">Business Class, Redefined</h3>
          <p className="promo-text">
            Experience lie-flat seats, gourmet dining, and priority boarding on select routes.
          </p>
          <button className="btn-gold promo-btn">Explore Business →</button>
        </div>
        <div className="promo-card promo-card-right">
          <div className="promo-badge promo-badge-alt">Tip</div>
          <h3 className="promo-title">Flexible Booking</h3>
          <p className="promo-text">
            Change or cancel your booking at no extra charge up to 24 hours before departure.
          </p>
          <button className="btn-secondary promo-btn" onClick={() => navigate('/register')}>
            Register for Free →
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
