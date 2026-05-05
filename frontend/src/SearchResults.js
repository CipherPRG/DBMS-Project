// ==========================================
//  pages/SearchResults.js
//  Shows flights matching source + destination.
//  Includes filters (price, airline, time) and
//  sorting (price, departure, duration).
// ==========================================

import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchFlights } from './api';
import FlightCard from './FlightCard';
import { calcDuration } from './helpers';
import './SearchResults.css';

// Skeleton loader shown while fetching
function SkeletonCard() {
  return (
    <div className="flight-card-skeleton">
      <div className="skeleton-block" style={{width:46,height:46,borderRadius:10}} />
      <div style={{flex:1,display:'flex',flexDirection:'column',gap:8}}>
        <div className="skeleton-block" style={{height:14,width:'40%'}} />
        <div className="skeleton-block" style={{height:20,width:'70%'}} />
      </div>
      <div className="skeleton-block" style={{width:80,height:36,borderRadius:8}} />
    </div>
  );
}

export default function SearchResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = location.state || {};

  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter + sort state
  const [sortBy, setSortBy] = useState('price');
  const [filterAirline, setFilterAirline] = useState('All');
  const [filterMaxPrice, setFilterMaxPrice] = useState(100000);
  const [filterTime, setFilterTime] = useState('All');

  useEffect(() => {
    if (!searchParams.source || !searchParams.destination) {
      navigate('/');
      return;
    }
    async function load() {
      try {
        setLoading(true);
        setError('');
        const data = await fetchFlights(searchParams.source, searchParams.destination);
        setFlights(data);
        // Initialize max price from results
        if (data.length > 0) {
          const maxP = Math.max(...data.map(f => f.price));
          setFilterMaxPrice(Math.ceil(maxP / 1000) * 1000);
        }
      } catch (e) {
        setError(e.message || 'Failed to load flights');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [searchParams.source, searchParams.destination]);

  // Unique airlines for filter dropdown
  const airlineOptions = useMemo(() => {
    const set = new Set(flights.map(f => f.airline));
    return ['All', ...Array.from(set)];
  }, [flights]);

  // Apply filters + sorting
  const filtered = useMemo(() => {
    let result = [...flights];

    // Airline filter
    if (filterAirline !== 'All') {
      result = result.filter(f => f.airline === filterAirline);
    }

    // Price filter
    result = result.filter(f => f.price <= filterMaxPrice);

    // Time of day filter
    if (filterTime !== 'All') {
      result = result.filter(f => {
        const hour = new Date(f.departure).getHours();
        if (filterTime === 'Morning')   return hour >= 5 && hour < 12;
        if (filterTime === 'Afternoon') return hour >= 12 && hour < 17;
        if (filterTime === 'Evening')   return hour >= 17 && hour < 21;
        if (filterTime === 'Night')     return hour >= 21 || hour < 5;
        return true;
      });
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === 'price')    return a.price - b.price;
      if (sortBy === 'departure') return new Date(a.departure) - new Date(b.departure);
      if (sortBy === 'duration') {
        const dA = Math.abs(new Date(a.arrival) - new Date(a.departure));
        const dB = Math.abs(new Date(b.arrival) - new Date(b.departure));
        return dA - dB;
      }
      return 0;
    });

    return result;
  }, [flights, filterAirline, filterMaxPrice, filterTime, sortBy]);

  const maxPriceInData = useMemo(() =>
    flights.length > 0 ? Math.ceil(Math.max(...flights.map(f => f.price)) / 1000) * 1000 : 100000,
  [flights]);

  return (
    <div className="page-wrapper page-fade">
      <div className="container sr-container">

        {/* Header */}
        <div className="sr-header">
          <div>
            <div className="sr-route">
              <span className="sr-city">{searchParams.source}</span>
              <span className="sr-arrow">→</span>
              <span className="sr-city">{searchParams.destination}</span>
            </div>
            {!loading && (
              <p className="sr-count">
                {filtered.length} flight{filtered.length !== 1 ? 's' : ''} found
                {searchParams.date ? ` · ${searchParams.date}` : ''}
              </p>
            )}
          </div>
          <button className="btn-secondary" onClick={() => navigate('/')}>
            ← Modify Search
          </button>
        </div>

        <div className="sr-layout">
          {/* Sidebar Filters */}
          <aside className="sr-sidebar">
            <div className="filter-panel">
              <h3 className="filter-title">Filters</h3>

              {/* Sort By */}
              <div className="filter-section">
                <div className="filter-label">Sort by</div>
                <div className="filter-options">
                  {['price','departure','duration'].map(opt => (
                    <button
                      key={opt}
                      className={`filter-chip ${sortBy === opt ? 'active' : ''}`}
                      onClick={() => setSortBy(opt)}
                    >
                      {opt === 'price' ? '💰 Lowest Price' : opt === 'departure' ? '⏰ Earliest' : '⚡ Fastest'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Airline */}
              <div className="filter-section">
                <div className="filter-label">Airline</div>
                <select
                  className="form-input"
                  value={filterAirline}
                  onChange={e => setFilterAirline(e.target.value)}
                >
                  {airlineOptions.map(a => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              {/* Price Range */}
              <div className="filter-section">
                <div className="filter-label">
                  Max Price: <span className="filter-value">₹{filterMaxPrice.toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  className="price-range"
                  min={0}
                  max={maxPriceInData}
                  step={500}
                  value={filterMaxPrice}
                  onChange={e => setFilterMaxPrice(Number(e.target.value))}
                />
                <div className="price-range-labels">
                  <span>₹0</span>
                  <span>₹{maxPriceInData.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Departure Time */}
              <div className="filter-section">
                <div className="filter-label">Departure Time</div>
                <div className="filter-options">
                  {['All','Morning','Afternoon','Evening','Night'].map(t => (
                    <button
                      key={t}
                      className={`filter-chip ${filterTime === t ? 'active' : ''}`}
                      onClick={() => setFilterTime(t)}
                    >
                      {t === 'All' ? '🌍 All' :
                       t === 'Morning' ? '🌅 Morning' :
                       t === 'Afternoon' ? '☀️ Afternoon' :
                       t === 'Evening' ? '🌇 Evening' : '🌙 Night'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset */}
              <button
                className="btn-secondary"
                style={{width:'100%',marginTop:8}}
                onClick={() => {
                  setFilterAirline('All');
                  setFilterMaxPrice(maxPriceInData);
                  setFilterTime('All');
                  setSortBy('price');
                }}
              >
                Reset Filters
              </button>
            </div>
          </aside>

          {/* Results */}
          <div className="sr-results">
            {loading ? (
              Array.from({length:5}).map((_,i) => <SkeletonCard key={i} />)
            ) : error ? (
              <div className="empty-state">
                <div className="empty-icon">⚠️</div>
                <h3>Something went wrong</h3>
                <p>{error}</p>
                <button className="btn-primary" style={{marginTop:16}} onClick={() => navigate('/')}>
                  Go Back
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✈️</div>
                <h3>No flights found</h3>
                <p>Try adjusting your filters or search a different route.</p>
              </div>
            ) : (
              <div className="results-list">
                {filtered.map(f => (
                  <FlightCard
                    key={f.schedule_id}
                    flight={f}
                    searchParams={searchParams}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
