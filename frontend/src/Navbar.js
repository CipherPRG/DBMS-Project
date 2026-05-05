// ==========================================
//  components/Navbar.js
//  Sticky top navigation bar.
//  Responsive with hamburger menu on mobile.
// ==========================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Add shadow when user scrolls
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Close menu on route change
  useEffect(() => { setMenuOpen(false); }, [location]);

  function handleLogout() {
    logout();
    navigate('/');
  }

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <nav className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-inner container">
        {/* Brand / Logo */}
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">✈</span>
          <span className="brand-name">SkyWave</span>
        </Link>

        {/* Desktop Links */}
        <div className="navbar-links hide-mobile">
          <Link to="/" className={isActive('/')}>Home</Link>
          <Link to="/flights" className={isActive('/flights')}>All Flights</Link>
          <Link to="/waitlist" className={isActive('/waitlist')}>Waitlist</Link>
          {isLoggedIn && (
            <Link to="/my-bookings" className={isActive('/my-bookings')}>My Bookings</Link>
          )}
        </div>

        {/* Desktop Auth */}
        <div className="navbar-auth hide-mobile">
          {isLoggedIn ? (
            <div className="nav-user">
              <span className="nav-user-name">
                <span className="nav-user-avatar">{user?.name?.[0]?.toUpperCase()}</span>
                {user?.name}
              </span>
              <button onClick={handleLogout} className="btn-secondary nav-btn">Sign Out</button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-secondary nav-btn">Sign In</Link>
              <Link to="/register" className="btn-primary nav-btn">Get Started</Link>
            </>
          )}
        </div>

        {/* Hamburger */}
        <button
          className="hamburger"
          onClick={() => setMenuOpen(o => !o)}
          aria-label="Toggle menu"
        >
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="mobile-menu">
          <Link to="/" className="mobile-link">Home</Link>
          <Link to="/flights" className="mobile-link">All Flights</Link>
          <Link to="/waitlist" className="mobile-link">Waitlist</Link>
          {isLoggedIn && (
            <Link to="/my-bookings" className="mobile-link">My Bookings</Link>
          )}
          <div className="mobile-divider" />
          {isLoggedIn ? (
            <button onClick={handleLogout} className="mobile-link mobile-logout">Sign Out</button>
          ) : (
            <>
              <Link to="/login" className="mobile-link">Sign In</Link>
              <Link to="/register" className="mobile-link mobile-cta">Get Started →</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
