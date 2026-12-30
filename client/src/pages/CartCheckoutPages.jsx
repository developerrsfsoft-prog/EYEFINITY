import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';

export function CartPage() {
  const { cart, updateCartItemQty, removeCartItem } = useApp();

  return (
    <>
      <SeoHead title="Shopping Bag" description="Review your EYEFINITY eyewear frames, lens configurations, and prescription status." canonicalPath="/cart" />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">YOUR SELECTION</span>
          <h1 className="h-section">Shopping Bag ({cart.itemCount})</h1>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          {cart.items.length === 0 ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 56 }}>
              <ShoppingBag size={38} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
              <h2 className="h-card" style={{ marginBottom: 8 }}>Your EYEFINITY bag is empty</h2>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 22 }}>
                Explore our Canadian optical silhouettes or start configuring your custom prescription lenses.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/eyeglasses" className="btn btn-primary btn-sm">Shop Eyeglasses</Link>
                <Link to="/lenses" className="btn btn-outline btn-sm">Open Lens Wizard</Link>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(300px, 0.85fr)', gap: 32, alignItems: 'start' }} className="wizard-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {cart.items.map((item) => (
                  <div key={item.id} className="card-box" style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                    <img
                      src={item.product_image || '/assets/images/lab-bench.jpg'}
                      alt={item.product_name || 'Optical Item'}
                      style={{ width: 132, height: 100, objectFit: 'cover', borderRadius: 4, background: 'var(--bg-card-img)' }}
                    />
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <div>
                          <h3 className="h-card" style={{ fontSize: '1.35rem' }}>
                            {item.product_name || 'Lens Replacement Order'}
                          </h3>
                          {item.variant_name && (
                            <div className="mono-spec">
                              Finish: {item.variant_name}
                              {item.configuration?.frameSize ? ` • Size: ${item.configuration.frameSize}` : ''}
                              {item.measurement_code ? ` • ${item.measurement_code}` : ''}
                            </div>
                          )}
                        </div>
                        <strong style={{ fontSize: 17 }}>{formatCAD(item.line_total_cad)}</strong>
                      </div>

                      <div style={{ marginTop: 10, fontSize: 13, color: 'var(--ink-body)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div>Frame: {formatCAD(item.unit_frame_price_cad)}</div>
                        {item.lens_type_name && (
                          <div style={{ color: 'var(--accent)' }}>
                            <strong>Lenses:</strong> {item.lens_type_name} ({formatCAD(item.unit_lens_price_cad)})
                          </div>
                        )}
                        {item.lens_coatings?.length > 0 && (
                          <div>
                            <strong>Enhancements:</strong> {item.lens_coatings.map((c) => c.name).join(', ')}
                          </div>
                        )}
                        {item.rx_method && (
                          <div>
                            <strong>Prescription:</strong> {item.rx_method.replace('_', ' ')} ({item.rx_status?.replace('_', ' ')})
                            {item.rx_filename ? ` — ${item.rx_filename}` : ''}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 3 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 32, minWidth: 32 }}
                            onClick={() =>
                              item.quantity > 1
                                ? updateCartItemQty(item.id, item.quantity - 1)
                                : removeCartItem(item.id)
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ padding: '0 12px', fontSize: 13 }}>{item.quantity}</span>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 32, minWidth: 32 }}
                            onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => removeCartItem(item.id)}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <aside className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                <span className="eyebrow">ORDER SUMMARY</span>
                <h2 className="h-card" style={{ margin: '6px 0 18px' }}>Totals (CAD)</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, marginBottom: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal</span>
                    <strong>{formatCAD(cart.subtotal_cad)}</strong>
                  </div>
                  {Number(cart.discount_cad || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0e6251', fontWeight: 600 }}>
                      <span>{cart.discount_label || 'Multi-Frame Discount'}</span>
                      <span>−{formatCAD(cart.discount_cad)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Shipping</span>
                    <strong>{cart.shipping_cad === 0 ? 'Complimentary' : formatCAD(cart.shipping_cad)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Estimated Tax (HST/GST)</span>
                    <strong>{formatCAD(cart.tax_cad)}</strong>
                  </div>
                </div>
                <div
                  style={{
                    borderTop: '1px solid var(--border-strong)',
                    paddingTop: 14,
                    marginBottom: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 18,
                  }}
                >
                  <strong>Estimated Total</strong>
                  <strong>{formatCAD(cart.total_cad)}</strong>
                </div>
                <Link to="/checkout" className="btn btn-primary btn-full">
                  Proceed to Checkout <ArrowRight size={14} />
                </Link>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

const CANADIAN_PROVINCES = [
  'ON', 'BC', 'QC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT',
];

export function CheckoutPage() {
  const { cart, user, refreshCart, notify } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' | 'online'
  const [payCaps, setPayCaps] = useState({
    cod_enabled: true,
    cod_fee_cad: 0,
    online_payment_enabled: true,
    payment_gateway_provider: 'pending_client_configuration',
    live_gateway_ready: false,
  });

  const [form, setForm] = useState({
    customer_name: user?.customer ? `${user.customer.first_name} ${user.customer.last_name}` : '',
    customer_email: user?.email || '',
    customer_phone: user?.customer?.phone || '',
    line1: '',
    line2: '',
    city: '',
    province: 'ON',
    postal_code: '',
    country: 'Canada',
    customer_notes: '',
    save_address: Boolean(user),
  });

  useEffect(() => {
    apiRequest('/api/payments/methods')
      .then((caps) => {
        setPayCaps(caps);
        if (!caps.cod_enabled && caps.online_payment_enabled) {
          setPaymentMethod('online');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/auth/addresses')
      .then((res) => {
        const list = res.addresses || [];
        setSavedAddresses(list);
        const def = list[0];
        if (def) {
          setForm((prev) => ({
            ...prev,
            customer_name: prev.customer_name || def.recipient_name,
            customer_phone: prev.customer_phone || def.phone,
            line1: prev.line1 || def.line1,
            line2: prev.line2 || def.line2,
            city: prev.city || def.city,
            province: def.province || 'ON',
            postal_code: prev.postal_code || def.postal_code,
          }));
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          customer_phone: form.customer_phone,
          payment_method: paymentMethod,
          shipping_address: {
            line1: form.line1,
            line2: form.line2,
            city: form.city,
            province: form.province,
            postal_code: form.postal_code,
            country: form.country,
          },
          customer_notes: form.customer_notes,
          save_address: Boolean(user && form.save_address),
        },
      });
      await refreshCart();
      if (res.checkout_redirect_url) {
        window.location.href = res.checkout_redirect_url;
        return;
      }
      notify(
        paymentMethod === 'cod'
          ? `COD Order ${res.order.order_number} confirmed!`
          : `Order ${res.order.order_number} recorded.`
      );
      navigate(
        `/order-confirmation/${res.order.order_number}?email=${encodeURIComponent(form.customer_email)}`,
        { state: { order: res.order, paymentNotice: res.payment_notice } }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container section" style={{ textAlign: 'center' }}>
        <h1 className="h-section">Your Bag Is Empty</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>Add a frame or lens build before checking out.</p>
        <Link to="/eyeglasses" className="btn btn-primary">Shop Optical Frames</Link>
      </div>
    );
  }

  return (
    <>
      <SeoHead title="Checkout" description="Complete your EYEFINITY optical order and shipping details." canonicalPath="/checkout" />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">SECURE CHECKOUT</span>
          <h1 className="h-section">Shipping &amp; Order Confirmation</h1>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmitOrder}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 0.9fr)', gap: 32, alignItems: 'start' }} className="wizard-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                {/* Customer Details */}
                <div className="card-box">
                  <span className="eyebrow">01 / CUSTOMER DETAILS</span>
                  <h2 className="h-card" style={{ margin: '6px 0 16px' }}>Contact Information</h2>
                  <div className="field">
                    <label htmlFor="ch-name">Full Name *</label>
                    <input
                      id="ch-name"
                      className="input"
                      required
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 14 }}>
                    <div className="field">
                      <label htmlFor="ch-email">Email Address *</label>
                      <input
                        id="ch-email"
                        type="email"
                        className="input"
                        required
                        value={form.customer_email}
                        onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ch-phone">Phone Number</label>
                      <input
                        id="ch-phone"
                        className="input"
                        value={form.customer_phone}
                        onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Details */}
                <div className="card-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <span className="eyebrow">02 / SHIPPING ADDRESS</span>
                      <h2 className="h-card" style={{ marginTop: 4 }}>Canadian Delivery Destination</h2>
                    </div>
                    {savedAddresses.length > 0 && (
                      <select
                        className="select"
                        style={{ width: 'auto', minHeight: 36, fontSize: 12.5 }}
                        onChange={(e) => {
                          const found = savedAddresses.find((a) => String(a.id) === e.target.value);
                          if (found) {
                            setForm((p) => ({
                              ...p,
                              line1: found.line1,
                              line2: found.line2 || '',
                              city: found.city,
                              province: found.province,
                              postal_code: found.postal_code,
                            }));
                          }
                        }}
                      >
                        <option value="">Use Saved Address...</option>
                        {savedAddresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}: {a.line1}, {a.city}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="ch-line1">Street Address *</label>
                    <input
                      id="ch-line1"
                      className="input"
                      required
                      value={form.line1}
                      onChange={(e) => setForm({ ...form, line1: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ch-line2">Suite / Unit (Optional)</label>
                    <input
                      id="ch-line2"
                      className="input"
                      value={form.line2}
                      onChange={(e) => setForm({ ...form, line2: e.target.value })}
                    />
                  </div>
                  <div className="grid-3" style={{ gap: 12 }}>
                    <div className="field">
                      <label htmlFor="ch-city">City *</label>
                      <input
                        id="ch-city"
                        className="input"
                        required
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ch-prov">Province *</label>
                      <select
                        id="ch-prov"
                        className="select"
                        value={form.province}
                        onChange={(e) => setForm({ ...form, province: e.target.value })}
                      >
                        {CANADIAN_PROVINCES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="ch-postal">Postal Code *</label>
                      <input
                        id="ch-postal"
                        className="input"
                        required
                        placeholder="M5V 2T6"
                        value={form.postal_code}
                        onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 8 }}>
                    <label htmlFor="ch-notes">Delivery or Optical Notes</label>
                    <textarea
                      id="ch-notes"
                      className="textarea"
                      style={{ minHeight: 72 }}
                      value={form.customer_notes}
                      onChange={(e) => setForm({ ...form, customer_notes: e.target.value })}
                    />
                  </div>
                  {user && (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={form.save_address}
                        onChange={(e) => setForm({ ...form, save_address: e.target.checked })}
                      />
                      Save this shipping address to my EYEFINITY account
                    </label>
                  )}
                </div>

                {/* Payment Method Selector: Cash on Delivery (COD) + Online Payment */}
                <div className="card-box">
                  <span className="eyebrow">03 / PAYMENT METHOD</span>
                  <h2 className="h-card" style={{ margin: '6px 0 14px' }}>
                    Choose How You&apos;d Like to Pay
                  </h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {payCaps.cod_enabled && (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 16,
                          borderRadius: 6,
                          cursor: 'pointer',
                          border:
                            paymentMethod === 'cod'
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border)',
                          background: paymentMethod === 'cod' ? 'var(--accent-soft)' : '#fff',
                        }}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value="cod"
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          style={{ marginTop: 4 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                              <Banknote size={18} color="var(--accent)" /> Cash on Delivery (COD)
                            </strong>
                            <span className="badge badge-teal">
                              {payCaps.cod_fee_cad > 0 ? `+${formatCAD(payCaps.cod_fee_cad)} Fee` : 'No Extra Fee'}
                            </span>
                          </div>
                          <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-body)' }}>
                            Pay directly in cash or courier terminal when your EYEFINITY eyewear arrives at your door.
                            Order is confirmed immediately and queued for our Canadian optical lab.
                          </p>
                        </div>
                      </label>
                    )}

                    {payCaps.online_payment_enabled && (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 16,
                          borderRadius: 6,
                          cursor: 'pointer',
                          border:
                            paymentMethod === 'online'
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border)',
                          background: paymentMethod === 'online' ? 'var(--accent-soft)' : '#fff',
                        }}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value="online"
                          checked={paymentMethod === 'online'}
                          onChange={() => setPaymentMethod('online')}
                          style={{ marginTop: 4 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                              <CreditCard size={18} color="var(--accent)" /> Online Payment (Card / Apple Pay / Interac)
                            </strong>
                            <span className="badge">
                              {payCaps.live_gateway_ready ? 'Stripe Live Ready' : 'Gateway Ready (Pending Keys)'}
                            </span>
                          </div>
                          <p style={{ margin: '6px 0 8px', fontSize: 13, color: 'var(--ink-body)' }}>
                            {payCaps.live_gateway_ready
                              ? 'You will be redirected to our encrypted Stripe Checkout page to complete payment securely.'
                              : 'Stripe Checkout & webhook integration is built and ready. Until the store owner adds live STRIPE_SECRET_KEY in .env, placing an Online Payment order logs your order without charging or simulating payment.'}
                          </p>
                          <div className="payment-pills">
                            {['VISA', 'MASTERCARD', 'AMEX', 'APPLE PAY', 'INTERAC'].map((pm) => (
                              <span key={pm} className="payment-pill">{pm}</span>
                            ))}
                          </div>
                        </div>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Order Summary Sidebar */}
              <aside className="card-box" style={{ background: 'var(--bg-ivory)', position: 'sticky', top: 96 }}>
                <span className="eyebrow">ORDER SUMMARY</span>
                <h3 className="h-card" style={{ margin: '6px 0 16px' }}>Items ({cart.itemCount})</h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                  {cart.items.map((item) => (
                    <div key={item.id} style={{ paddingBottom: 12, borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong>{item.product_name || 'Lens Replacement'} &times; {item.quantity}</strong>
                        <span>{formatCAD(item.line_total_cad)}</span>
                      </div>
                      {item.variant_name && (
                        <div style={{ color: 'var(--ink-muted)' }}>
                          Finish: {item.variant_name}
                          {item.configuration?.frameSize ? (
                            <> • Frame Size: <strong style={{ color: 'var(--ink)' }}>{item.configuration.frameSize}</strong></>
                          ) : null}
                        </div>
                      )}
                      {!item.variant_name && item.configuration?.frameSize && (
                        <div style={{ color: 'var(--ink-muted)' }}>
                          Frame Size: <strong style={{ color: 'var(--ink)' }}>{item.configuration.frameSize}</strong>
                        </div>
                      )}
                      {item.lens_type_name && (
                        <div style={{ color: 'var(--accent)' }}>Lenses: {item.lens_type_name}</div>
                      )}
                      {item.lens_coatings?.length > 0 && (
                        <div style={{ color: 'var(--ink-muted)' }}>
                          Coatings: {item.lens_coatings.map((c) => c.name).join(', ')}
                        </div>
                      )}
                      {item.rx_method && (
                        <div style={{ color: 'var(--ink-muted)' }}>
                          Prescription: {item.rx_method.replace('_', ' ')} ({item.rx_status?.replace('_', ' ')})
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal</span>
                    <strong>{formatCAD(cart.subtotal_cad)}</strong>
                  </div>
                  {Number(cart.discount_cad || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0e6251', fontWeight: 600 }}>
                      <span>{cart.discount_label || 'Multi-Frame Discount'}</span>
                      <span>−{formatCAD(cart.discount_cad)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Shipping</span>
                    <strong>{cart.shipping_cad === 0 ? 'Complimentary' : formatCAD(cart.shipping_cad)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Estimated Tax</span>
                    <strong>{formatCAD(cart.tax_cad)}</strong>
                  </div>
                  {paymentMethod === 'cod' && payCaps.cod_fee_cad > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>COD Handling Fee</span>
                      <strong>{formatCAD(payCaps.cod_fee_cad)}</strong>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border-strong)',
                    paddingTop: 14,
                    marginBottom: 18,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 19,
                  }}
                >
                  <strong>Total (CAD)</strong>
                  <strong>
                    {formatCAD(
                      Number(cart.total_cad || 0) +
                        (paymentMethod === 'cod' ? Number(payCaps.cod_fee_cad || 0) : 0)
                    )}
                  </strong>
                </div>

                <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                  <ShieldCheck size={15} />{' '}
                  {busy
                    ? 'Processing Order...'
                    : paymentMethod === 'cod'
                    ? 'Confirm Cash on Delivery Order'
                    : payCaps.live_gateway_ready
                    ? 'Proceed to Secure Online Payment'
                    : 'Place Online Payment Order (Pending Gateway Keys)'}
                </button>
              </aside>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const email = searchParams.get('email') || '';
    apiRequest(`/api/orders/${orderNumber}${email ? `?email=${encodeURIComponent(email)}` : ''}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderNumber, searchParams]);

  return (
    <>
      <SeoHead title={`Order ${orderNumber}`} description="EYEFINITY order confirmation summary." canonicalPath={`/order-confirmation/${orderNumber}`} />
      <section className="section-sm section-white">
        <div className="container" style={{ maxWidth: 820 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 48 }}>Loading order confirmation...</div>
          ) : error || !order ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 48 }}>
              <h1 className="h-card">Unable to Load Order</h1>
              <p style={{ color: 'var(--ink-muted)' }}>{error}</p>
              <Link to="/account" className="btn btn-primary btn-sm">Go to Account</Link>
            </div>
          ) : (
            <div className="card-box">
              <div style={{ textAlign: 'center', paddingBottom: 24, borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
                <CheckCircle2 size={48} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
                <span className="eyebrow">ORDER CONFIRMED</span>
                <h1 className="h-section" style={{ fontSize: '2.2rem' }}>{order.order_number}</h1>
                <p style={{ color: 'var(--ink-body)', margin: 0 }}>
                  Thank you, <strong>{order.customer_name}</strong>. Your optical order has been confirmed and sent to our Canadian optical lab for verification and crafting.
                </p>
              </div>

              {order.payment_method === 'cod' ? (
                <div className="alert alert-info">
                  <strong>Payment Method: Cash on Delivery (COD)</strong> — Confirmed! Please pay{' '}
                  <strong>{formatCAD(order.total_cad)}</strong> to the courier upon delivery.
                </div>
              ) : (
                <div className="alert alert-warn">
                  <strong>Payment Method: Online Payment</strong> —{' '}
                  {order.payment_status === 'pending_gateway_configuration'
                    ? 'Your order is reserved. Our concierge team will follow up shortly to complete secure card payment — no card has been charged yet.'
                    : 'Payment confirmed.'}
                </div>
              )}

              <div className="grid-2" style={{ gap: 20, marginBottom: 22, fontSize: 13.5 }}>
                <div>
                  <div className="mono-spec">ORDER &amp; PRESCRIPTION STATUS</div>
                  <div>Order Status: <strong>{order.order_status.replace(/_/g, ' ')}</strong></div>
                  <div>Prescription Status: <strong>{order.prescription_status.replace(/_/g, ' ')}</strong></div>
                </div>
                <div>
                  <div className="mono-spec">SHIPPING DESTINATION</div>
                  <div>{order.shipping_address?.line1} {order.shipping_address?.line2}</div>
                  <div>
                    {order.shipping_address?.city}, {order.shipping_address?.province}{' '}
                    {order.shipping_address?.postal_code}, {order.shipping_address?.country}
                  </div>
                </div>
              </div>

              <div className="data-table-wrap" style={{ marginBottom: 22 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Item &amp; Lens Configuration</th>
                      <th>Qty</th>
                      <th>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <strong>{i.title}</strong>
                          {(i.variant_name || i.configuration?.frameSize) && (
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                              {i.variant_name ? `Finish: ${i.variant_name}` : ''}
                              {i.variant_name && i.configuration?.frameSize ? ' • ' : ''}
                              {i.configuration?.frameSize ? (
                                <>Frame Size: <strong style={{ color: 'var(--ink)' }}>{i.configuration.frameSize}</strong></>
                              ) : null}
                            </div>
                          )}
                          {i.lens_type_name && <div style={{ fontSize: 12, color: 'var(--accent)' }}>Lenses: {i.lens_type_name}</div>}
                          {i.lens_coatings?.length > 0 && (
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                              Enhancements: {i.lens_coatings.map((c) => c.name).join(', ')}
                            </div>
                          )}
                        </td>
                        <td>{i.quantity}</td>
                        <td><strong>{formatCAD(i.line_total_cad)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 18 }}>
                  Total ({order.currency}): <strong>{formatCAD(order.total_cad)}</strong>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Link to="/account" className="btn btn-outline btn-sm">View Order History</Link>
                  <Link to="/shop" className="btn btn-primary btn-sm">Continue Shopping</Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
