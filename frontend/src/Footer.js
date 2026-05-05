// ==========================================
//  components/Footer.js
//  Modern airline-styled footer
// ==========================================

import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner container">
        {/* Brand Column */}
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="footer-logo-icon">✈</span>
            <span className="footer-logo-name">SkyWave</span>
          </div>
          <p className="footer-tagline">
            Connecting destinations, crafting journeys. Fly with comfort and confidence.
          </p>
          <div className="footer-socials">
            <a href="#!" className="social-btn" aria-label="Twitter">𝕏</a>
            <a href="#!" className="social-btn" aria-label="Instagram">▶</a>
            <a href="#!" className="social-btn" aria-label="LinkedIn">in</a>
          </div>
        </div>

        {/* Links */}
        <div className="footer-links-group">
          <h4 className="footer-heading">Explore</h4>
          <Link to="/" className="footer-link">Home</Link>
          <Link to="/flights" className="footer-link">All Flights</Link>
          <Link to="/waitlist" className="footer-link">Waitlist</Link>
          <Link to="/my-bookings" className="footer-link">My Bookings</Link>
        </div>

        <div className="footer-links-group">
          <h4 className="footer-heading">Account</h4>
          <Link to="/login" className="footer-link">Sign In</Link>
          <Link to="/register" className="footer-link">Register</Link>
        </div>

        <div className="footer-links-group">
          <h4 className="footer-heading">Support</h4>
          <a href="#!" className="footer-link">Help Center</a>
          <a href="#!" className="footer-link">Cancellation Policy</a>
          <a href="#!" className="footer-link">Privacy Policy</a>
          <a href="#!" className="footer-link">Terms of Service</a>
        </div>
      </div>

      <div className="footer-bottom container">
        <p>© 2025 SkyWave Airlines. All rights reserved.</p>
        <p className="footer-powered">Powered by FastAPI & React</p>
      </div>
    </footer>
  );
}
