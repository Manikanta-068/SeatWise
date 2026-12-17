import { useState } from 'react';
import { Search, ShieldCheck, Building2, Calendar, Clock, MapPin, LogIn } from 'lucide-react';
import api from '../api';

export default function PublicLanding({ onLoginSuccess }) {
  const [rollInput, setRollInput] = useState('24CSE001');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  async function handleLookup(e) {
    e.preventDefault();
    if (!rollInput.trim()) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const { data } = await api.get(`/public/lookup/${encodeURIComponent(rollInput.trim())}`);
      setLookupResult(data);
    } catch (err) {
      setLookupError(err.response?.data?.error || 'Could not find seat allocation');
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleLogin(e, overrideEmail, overridePass) {
    if (e) e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const { data } = await api.post('/auth/login', {
        email: overrideEmail ?? email,
        password: overridePass ?? password,
      });
      localStorage.setItem('seatwise_token', data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  }

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, alignItems: 'start' }}>
        {/* Left: Public Seat Lookup */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span className="badge badge-blue">Public Seat Lookup</span>
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.65rem' }}>Find Your Examination Seat</h1>
          <p style={{ margin: '0 0 18px', color: 'var(--muted)', fontSize: '0.95rem' }}>
            Enter your university roll number to view your published examination hall, floor, and allocated seat.
          </p>

          <form onSubmit={handleLookup} style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            <input
              className="input"
              placeholder="e.g. 24CSE001, 24ECE003"
              value={rollInput}
              onChange={(e) => setRollInput(e.target.value)}
            />
            <button className="btn btn-primary" type="submit" disabled={lookupLoading}>
              <Search size={16} />
              {lookupLoading ? 'Searching...' : 'Lookup'}
            </button>
          </form>

          {lookupError && <div className="alert alert-danger">{lookupError}</div>}

          {lookupResult && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{lookupResult.student.name}</div>
                  <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                    {lookupResult.student.rollNumber} • {lookupResult.student.department?.name} (Sem {lookupResult.student.semester})
                  </div>
                </div>
                <span className="badge badge-green">{lookupResult.allocations.length} Published</span>
              </div>

              {lookupResult.allocations.length === 0 ? (
                <div className="alert alert-warning">No published seat allocations found for this roll number yet.</div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {lookupResult.allocations.map((a) => (
                    <div key={a.examId} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <strong style={{ fontSize: '0.95rem' }}>{a.examTitle}</strong>
                        <span className="badge badge-blue" style={{ fontSize: '0.85rem' }}>Seat {a.seatLabel}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.83rem', color: 'var(--muted)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={14} /> {a.date}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={14} /> {a.startTime} – {a.endTime}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Building2 size={14} /> {a.buildingName} (Floor {a.floor})
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={14} /> {a.hallName} [{a.hallCode}]
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Role-Based Sign In */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldCheck size={18} color="var(--primary)" />
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Portal Sign In</span>
          </div>
          <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: '0.9rem' }}>
            Sign in as an Administrator, Examination Officer, or Student.
          </p>

          {loginError && <div className="alert alert-danger">{loginError}</div>}

          <form onSubmit={(e) => handleLogin(e)} style={{ display: 'grid', gap: 12 }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Email</label>
              <input
                className="input"
                type="email"
                placeholder="officer@seatwise.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Password</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loginLoading}>
              <LogIn size={16} />
              {loginLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: 10 }}>
              QUICK DEMO LOGIN
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleLogin(null, 'admin@seatwise.edu', 'Password123!')}
              >
                Admin Demo
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleLogin(null, 'officer@seatwise.edu', 'Password123!')}
              >
                Officer Demo
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleLogin(null, 'student@seatwise.edu', 'Password123!')}
              >
                Student Demo (24CSE001)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
