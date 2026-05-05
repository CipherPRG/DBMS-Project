// ==========================================
//  pages/Register.js
//  New user registration form.
// ==========================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from './api';
import { useToast } from './ToastContext';


export default function Register() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'', confirm:'' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Name required';
    if (!form.email) e.email = 'Email required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (form.phone && !/^\d{10}$/.test(form.phone.replace(/\D/,''))) e.phone = 'Enter 10-digit number';
    if (!form.password) e.password = 'Password required';
    else if (form.password.length < 6) e.password = 'Min. 6 characters';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    return e;
  }

  async function handleSubmit(evt) {
    evt.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await registerUser({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      addToast('Account created! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      addToast(err.message || 'Registration failed', 'error');
      setErrors({ api: err.message });
    } finally {
      setLoading(false);
    }
  }

  const f = (field) => ({
    value: form[field],
    onChange: e => { setForm(p => ({...p, [field]: e.target.value})); setErrors(p => ({...p, [field]:''})); },
    className: `form-input ${errors[field] ? 'input-error' : ''}`,
  });

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      <div className="auth-card auth-card-wide">
        <div className="auth-logo">
          <span className="auth-logo-icon">✈</span>
          <span className="auth-logo-name">SkyWave</span>
        </div>

        <h1 className="auth-title">Create an account</h1>
        <p className="auth-sub">Join thousands of travellers on SkyWave</p>

        {errors.api && <div className="auth-error">{errors.api}</div>}

        <form onSubmit={handleSubmit} className="auth-form auth-form-grid">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input type="text" placeholder="Your full name" {...f('name')} />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input type="email" placeholder="you@example.com" {...f('email')} />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input type="tel" placeholder="+91 XXXXX XXXXX" {...f('phone')} />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
          </div>

          <div className="form-group" /> {/* spacer */}

          <div className="form-group">
            <label className="form-label">Password *</label>
            <input type="password" placeholder="Min. 6 characters" {...f('password')} autoComplete="new-password" />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input type="password" placeholder="Re-enter password" {...f('confirm')} autoComplete="new-password" />
            {errors.confirm && <span className="field-error">{errors.confirm}</span>}
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit auth-submit-full"
            disabled={loading}
          >
            {loading ? (
              <><span className="spinner" style={{width:18,height:18,borderWidth:2}} /> Creating account...</>
            ) : (
              'Create Account →'
            )}
          </button>
        </form>

        <div className="auth-divider"><span>Already have an account?</span></div>
        <Link to="/login" className="btn-secondary auth-alt-btn">Sign In</Link>
      </div>
    </div>
  );
}
