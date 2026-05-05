// ==========================================
//  pages/Login.js
//  Email/password login with glassmorphism card.
// ==========================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from './api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';


export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.email) e.email = 'Email required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.password) e.password = 'Password required';
    return e;
  }

  async function handleSubmit(evt) {
    evt.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const user = await loginUser(form);
      login(user);
      addToast(`Welcome back, ${user.name}! ✈`, 'success');
      navigate('/');
    } catch (err) {
      addToast(err.message || 'Invalid credentials', 'error');
      setErrors({ api: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo-icon">✈</span>
          <span className="auth-logo-name">SkyWave</span>
        </div>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Sign in to manage your bookings</p>

        {errors.api && (
          <div className="auth-error">{errors.api}</div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className={`form-input ${errors.email ? 'input-error' : ''}`}
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({...f, email: e.target.value}))}
              autoComplete="email"
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className={`form-input ${errors.password ? 'input-error' : ''}`}
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm(f => ({...f, password: e.target.value}))}
              autoComplete="current-password"
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading ? (
              <><span className="spinner" style={{width:18,height:18,borderWidth:2}} /> Signing in...</>
            ) : (
              'Sign In →'
            )}
          </button>
        </form>

        <div className="auth-divider"><span>New to SkyWave?</span></div>
        <Link to="/register" className="btn-secondary auth-alt-btn">Create an Account</Link>
      </div>
    </div>
  );
}
