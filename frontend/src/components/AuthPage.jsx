import React, { useState } from 'react';
import { ShieldCheck, User, Zap } from 'lucide-react';
import { apiFetch } from '../api';

export default function AuthPage({ onAuthSuccess }) {
  const [role, setRole] = useState('customer');
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setError('');
    if (nextRole === 'admin') {
      setMode('login');
    }
  };

  const fillDemo = (demoRole, demoEmail, demoPassword) => {
    setRole(demoRole);
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name, email, password, role: 'customer' }
          : { email, password, role };

      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand-lockup">
          <div className="brand-icon">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <div className="brand-title">
            Volt<span>Cart</span>
          </div>
        </div>
        <p className="auth-subtitle">Next-gen electronics &amp; hardware store</p>

        <div className="segmented-control">
          <button
            type="button"
            className={`segmented-btn ${role === 'customer' ? 'active' : ''}`}
            onClick={() => handleRoleChange('customer')}
          >
            <User size={15} />
            Customer
          </button>
          <button
            type="button"
            className={`segmented-btn ${role === 'admin' ? 'active' : ''}`}
            onClick={() => handleRoleChange('admin')}
          >
            <ShieldCheck size={15} />
            Admin
          </button>
        </div>

        {role === 'customer' ? (
          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`mode-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="admin-note">
            Admin sign-in only. New admin registration is disabled.
          </div>
        )}

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && role === 'customer' && (
            <div className="form-group">
              <label className="form-label" htmlFor="auth-name">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="form-input"
                placeholder="Jordan Vance"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder={role === 'admin' ? 'admin@voltcart.io' : 'alex@voltcart.io'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? 'Authenticating...'
              : mode === 'register'
              ? 'Register & Enter Store'
              : `Sign In as ${role === 'admin' ? 'Admin' : 'Customer'}`}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-title">Quick Demo Logins</div>
          <div className="demo-pills">
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('customer', 'alex@voltcart.io', 'customer123')}
            >
              Customer: Alex
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('customer', 'maya@voltcart.io', 'customer456')}
            >
              Customer: Maya
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('admin', 'admin@voltcart.io', 'admin123')}
            >
              Admin: VoltAdmin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
