import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';

export function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin' || user.role === 'super_admin') {
        navigate('/admin');
      } else {
        navigate('/account');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead title="Sign In" description="Sign in to your EYEFINITY customer or administrator account." canonicalPath="/login" />
      <section className="section-sm section-ivory">
        <div className="container" style={{ maxWidth: 460 }}>
          <div className="card-box">
            <span className="eyebrow">WELCOME BACK</span>
            <h1 className="h-card" style={{ fontSize: '1.9rem', margin: '6px 0 18px' }}>Sign In to EYEFINITY</h1>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="l-email">Email Address</label>
                <input id="l-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="l-pass">Password</label>
                <input id="l-pass" type="password" className="input" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                {busy ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontSize: 13 }}>
              <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>Create Account</Link>
              <Link to="/forgot-password" style={{ color: 'var(--ink-muted)' }}>Forgot Password?</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate('/account');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead title="Create Account" description="Create an EYEFINITY customer account to save prescriptions, addresses, wishlists, and track orders." canonicalPath="/register" />
      <section className="section-sm section-ivory">
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="card-box">
            <span className="eyebrow">EYEFINITY ACCOUNT</span>
            <h1 className="h-card" style={{ fontSize: '1.9rem', margin: '6px 0 18px' }}>Create Your Account</h1>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="r-first">First Name *</label>
                  <input id="r-first" className="input" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="r-last">Last Name *</label>
                  <input id="r-last" className="input" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="r-email">Email Address *</label>
                <input id="r-email" type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="r-phone">Phone (Optional)</label>
                <input id="r-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="r-pass">Password (min 8 characters) *</label>
                <input id="r-pass" type="password" minLength={8} className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                {busy ? 'Creating Account...' : 'Register Account'}
              </button>
            </form>
            <div style={{ marginTop: 16, fontSize: 13, textAlign: 'center' }}>
              Already have an account? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign In</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email } });
      setMessage(res.message);
      if (res.dev_reset_token) {
        setToken(res.dev_reset_token);
        setStep('reset');
      } else {
        setStep('reset');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token, new_password: newPassword },
      });
      setMessage(res.message);
      setStep('done');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <SeoHead title="Reset Password" description="Reset your EYEFINITY account password." canonicalPath="/forgot-password" />
      <section className="section-sm section-ivory">
        <div className="container" style={{ maxWidth: 480 }}>
          <div className="card-box">
            <span className="eyebrow">ACCOUNT RECOVERY</span>
            <h1 className="h-card" style={{ fontSize: '1.85rem', margin: '6px 0 16px' }}>Reset Your Password</h1>
            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-info">{message}</div>}

            {step === 'request' && (
              <form onSubmit={handleRequest}>
                <div className="field">
                  <label htmlFor="fp-email">Account Email</label>
                  <input id="fp-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary btn-full">Request Password Reset</button>
              </form>
            )}

            {step === 'reset' && (
              <form onSubmit={handleReset}>
                <div className="field">
                  <label htmlFor="fp-token">Reset Token</label>
                  <input id="fp-token" className="input" required value={token} onChange={(e) => setToken(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="fp-new">New Password (min 8 characters)</label>
                  <input id="fp-new" type="password" minLength={8} className="input" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary btn-full">Update Password</button>
              </form>
            )}

            {step === 'done' && (
              <Link to="/login" className="btn btn-primary btn-full">Return to Sign In</Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function AccountPage() {
  const { user, setUser, authLoading, logout, wishlist, notify } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [lensRequests, setLensRequests] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', phone: '', preferred_pd: '' });
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipient_name: '',
    line1: '',
    line2: '',
    city: '',
    province: 'ON',
    postal_code: '',
    phone: '',
    is_default: false,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (!user) return;

    if (user.customer) {
      setProfileForm({
        first_name: user.customer.first_name || '',
        last_name: user.customer.last_name || '',
        phone: user.customer.phone || '',
        preferred_pd: user.customer.preferred_pd || '',
      });
    }

    Promise.all([
      apiRequest('/api/orders/mine'),
      apiRequest('/api/auth/addresses'),
      apiRequest('/api/lens-replacement/mine'),
    ])
      .then(([oRes, aRes, lrRes]) => {
        setOrders(oRes.orders || []);
        setAddresses(aRes.addresses || []);
        setLensRequests(lrRes.requests || []);
      })
      .catch(console.error);
  }, [user, authLoading, navigate]);

  if (authLoading || !user) {
    return <div className="container section" style={{ textAlign: 'center' }}>Loading account...</div>;
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: profileForm });
      setUser(res.user);
      notify('Profile updated.');
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/addresses', { method: 'POST', body: newAddr });
      setAddresses((prev) => [res.address, ...prev]);
      setNewAddr({ label: 'Home', recipient_name: '', line1: '', line2: '', city: '', province: 'ON', postal_code: '', phone: '', is_default: false });
      notify('Address saved.');
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteAddress = async (id) => {
    await apiRequest(`/api/auth/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address deleted.');
  };

  return (
    <>
      <SeoHead title="My Account" description="Manage your EYEFINITY orders, prescriptions, profile, and saved addresses." canonicalPath="/account" />
      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span className="eyebrow">CUSTOMER PORTAL</span>
            <h1 className="h-section" style={{ marginBottom: 4 }}>
              Welcome, {user.customer?.first_name || user.admin?.full_name || user.email}
            </h1>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{user.email}</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {(user.role === 'admin' || user.role === 'super_admin') && (
              <Link to="/admin" className="btn btn-accent btn-sm">Open Admin Dashboard</Link>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
            {[
              ['orders', `Order History (${orders.length})`, Package],
              ['profile', 'Profile & PD', User],
              ['addresses', `Saved Addresses (${addresses.length})`, MapPin],
            ].map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setTab(key)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
            <Link to="/wishlist" className="btn btn-outline btn-sm">
              Wishlist ({wishlist.items.length})
            </Link>
          </div>

          {tab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {orders.length === 0 ? (
                <div className="card-box" style={{ textAlign: 'center', padding: 40 }}>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>You haven&apos;t placed any orders yet.</p>
                  <Link to="/eyeglasses" className="btn btn-primary btn-sm">Browse Optical Frames</Link>
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="card-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--border)', marginBottom: 12 }}>
                      <div>
                        <strong>{o.order_number}</strong>
                        <div className="mono-spec">{String(o.created_at).slice(0, 10)}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge badge-teal">{o.order_status.replace(/_/g, ' ')}</span>
                        <span className="badge">{o.payment_status.replace(/_/g, ' ')}</span>
                        <strong>{formatCAD(o.total_cad)}</strong>
                      </div>
                    </div>
                    {o.items.map((i) => (
                      <div key={i.id} style={{ fontSize: 13.5, marginBottom: 6 }}>
                        <strong>{i.title}</strong> &times; {i.quantity}{' '}
                        {i.variant_name ? `• Finish: ${i.variant_name}` : ''}
                        {i.configuration?.frameSize ? ` • Size: ${i.configuration.frameSize}` : ''}
                        {i.lens_type_name ? ` • ${i.lens_type_name}` : ''}
                      </div>
                    ))}
                  </div>
                ))
              )}

              {lensRequests.length > 0 && (
                <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                  <span className="eyebrow">LENS REPLACEMENT REQUESTS</span>
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {lensRequests.map((lr) => (
                      <div key={lr.id} style={{ background: '#fff', padding: 14, borderRadius: 4, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <strong>{lr.request_number}</strong> — {lr.frame_brand} {lr.frame_model} ({lr.lens_type_name})
                        </div>
                        <span className="badge badge-teal">{lr.compatibility_status.replace(/_/g, ' ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="card-box" style={{ maxWidth: 560 }}>
              <h2 className="h-card" style={{ marginBottom: 16 }}>Customer Profile</h2>
              <form onSubmit={handleSaveProfile}>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label htmlFor="p-first">First Name</label>
                    <input id="p-first" className="input" required value={profileForm.first_name} onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="p-last">Last Name</label>
                    <input id="p-last" className="input" required value={profileForm.last_name} onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label htmlFor="p-phone">Phone</label>
                    <input id="p-phone" className="input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="p-pd">Preferred PD (mm)</label>
                    <input id="p-pd" className="input" placeholder="e.g. 63.0" value={profileForm.preferred_pd} onChange={(e) => setProfileForm({ ...profileForm, preferred_pd: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Save Profile</button>
              </form>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="grid-2" style={{ gap: 28, alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {addresses.map((a) => (
                  <div key={a.id} className="card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontSize: 13.5 }}>
                      <span className="badge badge-teal" style={{ marginBottom: 6 }}>{a.label}</span>
                      <div><strong>{a.recipient_name}</strong></div>
                      <div>{a.line1} {a.line2}</div>
                      <div>{a.city}, {a.province} {a.postal_code}</div>
                      <div style={{ color: 'var(--ink-muted)' }}>{a.phone}</div>
                    </div>
                    <button type="button" className="icon-btn" onClick={() => handleDeleteAddress(a.id)} aria-label="Delete address">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                <h3 className="h-card" style={{ marginBottom: 14 }}>Add Saved Address</h3>
                <form onSubmit={handleAddAddress}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>Label</label>
                      <input className="input" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Recipient *</label>
                      <input className="input" required value={newAddr.recipient_name} onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Street Address *</label>
                    <input className="input" required value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} />
                  </div>
                  <div className="grid-3" style={{ gap: 10 }}>
                    <div className="field">
                      <label>City *</label>
                      <input className="input" required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Province *</label>
                      <input className="input" required value={newAddr.province} onChange={(e) => setNewAddr({ ...newAddr, province: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Postal Code *</label>
                      <input className="input" required value={newAddr.postal_code} onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> Save Address
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
