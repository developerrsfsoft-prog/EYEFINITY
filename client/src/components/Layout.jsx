import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCAD } from '../api/client';
import VariantFrameImage from './VariantFrameImage';

export function FloatingWhatsApp() {
  const { settings } = useApp();
  const location = useLocation();
  const [infoOpen, setInfoOpen] = useState(false);
  if (location.pathname.startsWith('/admin')) return null;
  const cleanNumber = (settings.whatsapp_number || '').replace(/\D/g, '');
  const buttonLabel = (settings.whatsapp_button_label || '').trim() || 'WhatsApp Concierge';
  const message = encodeURIComponent(
    settings.whatsapp_default_message ||
      'Hello EYEFINITY, I would like assistance choosing frames or prescription lenses.'
  );

  if (cleanNumber) {
    const waUrl = `https://wa.me/${cleanNumber}?text=${message}`;
    return (
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-fab"
        aria-label="Chat with EYEFINITY optical support on WhatsApp"
      >
        <MessageCircle size={18} />
        <span className="whatsapp-label">{buttonLabel}</span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        className="whatsapp-fab"
        onClick={() => setInfoOpen(true)}
        aria-label="WhatsApp optical support"
      >
        <MessageCircle size={18} />
        <span className="whatsapp-label">WhatsApp Support</span>
      </button>
      {infoOpen && (
        <div className="overlay-backdrop" onClick={() => setInfoOpen(false)}>
          <div
            className="modal-panel"
            style={{ maxWidth: 460, padding: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="eyebrow">WHATSAPP CONCIERGE</span>
              <button type="button" className="icon-btn" onClick={() => setInfoOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <h3 className="h-card" style={{ marginBottom: 10 }}>
              WhatsApp Number Pending Client Confirmation
            </h3>
            <p style={{ color: 'var(--ink-body)', fontSize: 14, marginBottom: 16 }}>
              The EYEFINITY WhatsApp click-to-chat integration is ready. Once the confirmed business WhatsApp
              number is entered in <strong>Admin Dashboard &rarr; Store Settings</strong> (or via{' '}
              <code>WHATSAPP_NUMBER</code> in <code>.env</code>), this button will launch WhatsApp directly with
              the pre-filled support message.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/contact" className="btn btn-primary btn-sm" onClick={() => setInfoOpen(false)}>
                Use Contact Form
              </Link>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setInfoOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function BagDrawer() {
  const { bagOpen, setBagOpen, cart, updateCartItemQty, removeCartItem, settings } = useApp();
  if (!bagOpen) return null;

  const remainingFreeShip = Math.max(
    0,
    (cart.free_shipping_threshold_cad || 120) - (cart.subtotal_cad || 0)
  );

  return (
    <div className="drawer-backdrop" onClick={() => setBagOpen(false)}>
      <aside
        className="drawer-panel"
        aria-label="Shopping Bag"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '20px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <span className="eyebrow">YOUR SELECTION</span>
            <h3 className="h-card">Shopping Bag ({cart.itemCount})</h3>
          </div>
          <button type="button" className="icon-btn" onClick={() => setBagOpen(false)} aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            padding: '10px 22px',
            background: 'var(--bg-ivory)',
            borderBottom: '1px solid var(--border)',
            fontSize: 12,
            color: 'var(--ink-body)',
          }}
        >
          {remainingFreeShip > 0
            ? `Add ${formatCAD(remainingFreeShip)} more for complimentary Canadian shipping.`
            : 'Complimentary Canadian shipping unlocked.'}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px' }}>
          {cart.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 12px' }}>
              <ShoppingBag size={36} strokeWidth={1.3} style={{ margin: '0 auto 12px', color: 'var(--ink-muted)' }} />
              <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>Your bag is currently empty.</p>
              <Link to="/eyeglasses" className="btn btn-primary btn-sm" onClick={() => setBagOpen(false)}>
                Explore Optical Frames
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    gap: 14,
                    paddingBottom: 16,
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <img
                    src={item.product_image || '/assets/images/lab-bench.jpg'}
                    alt={item.product_name || 'Optical Item'}
                    style={{
                      width: 82,
                      height: 66,
                      objectFit: 'cover',
                      borderRadius: 4,
                      background: 'var(--bg-card-img)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ fontSize: 14 }}>
                        {item.product_name || 'Lens Replacement Order'}
                      </strong>
                      <span className="price-tag" style={{ fontSize: 13.5 }}>
                        {formatCAD(item.line_total_cad)}
                      </span>
                    </div>
                    {item.product_id && (
                      <div className="mono-spec" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        Product ID: {item.product_code || item.product_id}
                        {item.model_no || item.product_sku ? ` • Model: ${item.model_no || item.product_sku}` : ''}
                      </div>
                    )}
                    {item.variant_name && (
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        Finish: {item.variant_name}
                        {item.configuration?.frameSize ? ` • Size: ${item.configuration.frameSize}` : ''}
                        {item.measurement_code ? ` • ${item.measurement_code}` : ''}
                      </div>
                    )}
                    {item.lens_type_name ? (
                      <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 2 }}>
                        Lenses: {item.configuration?.lensPackageName || item.lens_type_name}
                        {item.configuration?.powerMode ? ` • ${item.configuration.powerMode}` : ''}
                      </div>
                    ) : item.product_type === 'eyeglasses' ? (
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        Frame Only (No Lenses)
                      </div>
                    ) : null}
                    {item.lens_coatings?.length > 0 && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        Enhancements: {item.lens_coatings.map((c) => c.name).join(', ')}
                      </div>
                    )}
                    {item.rx_method && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        Prescription: {item.rx_method.replace('_', ' ')} ({item.rx_status?.replace('_', ' ')})
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 10,
                      }}
                    >
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          border: '1px solid var(--border)',
                          borderRadius: 3,
                        }}
                      >
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 28, minWidth: 28, padding: 0 }}
                          onClick={() =>
                            item.quantity > 1
                              ? updateCartItemQty(item.id, item.quantity - 1)
                              : removeCartItem(item.id)
                          }
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ padding: '0 10px', fontSize: 12.5 }}>{item.quantity}</span>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 28, minWidth: 28, padding: 0 }}
                          onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeCartItem(item.id)}
                        aria-label="Remove item"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <div style={{ padding: '18px 22px', borderTop: '1px solid var(--border)', background: 'var(--bg-ivory)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13.5 }}>
              <span>Subtotal</span>
              <strong>{formatCAD(cart.subtotal_cad)}</strong>
            </div>
            {Number(cart.discount_cad || 0) > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                  fontSize: 12.5,
                  color: '#0e6251',
                  fontWeight: 600,
                }}
              >
                <span>{cart.discount_label || 'Multi-Frame Discount'}</span>
                <span>−{formatCAD(cart.discount_cad)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
              <span style={{ color: 'var(--ink-muted)' }}>Canadian Shipping</span>
              <span>{cart.shipping_cad === 0 ? 'Complimentary' : formatCAD(cart.shipping_cad)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, fontSize: 14.5 }}>
              <strong>Estimated Total ({settings.currency_code || 'CAD'})</strong>
              <strong>{formatCAD(cart.total_cad)}</strong>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Link to="/cart" className="btn btn-outline btn-sm" onClick={() => setBagOpen(false)}>
                View Bag
              </Link>
              <Link to="/checkout" className="btn btn-primary btn-sm" onClick={() => setBagOpen(false)}>
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, wishlist } = useApp();
  const [selectedVariant, setSelectedVariant] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (quickViewProduct?.variants?.length) {
      const matched =
        quickViewProduct.variants.find((v) => v.id === quickViewProduct.initialVariantId) ||
        quickViewProduct.variants[0];
      setSelectedVariant(matched);
    } else {
      setSelectedVariant(null);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;
  const p = quickViewProduct;
  const isWished = wishlist.productIds.includes(p.id);
  const isEyewear = p.product_type === 'eyeglasses' || p.product_type === 'sunglasses';

  return (
    <div className="overlay-backdrop" onClick={() => setQuickViewProduct(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          style={{ position: 'absolute', top: 14, right: 14, zIndex: 5, background: '#fff' }}
        >
          <X size={18} />
        </button>
        <div className="grid-2" style={{ gap: 0 }}>
          <div style={{ background: 'var(--bg-card-img)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, minHeight: 300 }}>
            <VariantFrameImage
              src={p.primary_image}
              variant={selectedVariant}
              alt={`${p.name}${selectedVariant ? ` in ${selectedVariant.color_name}` : ''}`}
              style={{ maxHeight: 340, borderRadius: 4 }}
              loading="eager"
            />
          </div>
          <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {p.badge && <span className="badge badge-teal">{p.badge}</span>}
              {p.is_placeholder ? <span className="badge">Placeholder Catalog Item</span> : null}
            </div>
            <h2 className="h-card" style={{ fontSize: '1.85rem' }}>{p.name}</h2>
            <div className="mono-spec">
              ID: <strong style={{ color: 'var(--accent)' }}>{p.product_code || p.id}</strong> • Model: {p.model_no || p.sku}
              {p.measurement_code ? ` • ${p.measurement_code}` : ''}
              {p.shape_name ? ` • ${p.shape_name}` : ''} • {p.material}
            </div>
            <div className="price-tag" style={{ fontSize: 19 }}>{formatCAD(p.price_cad)}</div>
            <p style={{ fontSize: 13.5, color: 'var(--ink-body)', margin: 0 }}>{p.description}</p>

            {p.variants?.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Finish: {selectedVariant?.color_name}
                </div>
                <div className="swatches">
                  {p.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`swatch-dot ${selectedVariant?.id === v.id ? 'active' : ''}`}
                      style={{ backgroundColor: v.color_hex, width: 20, height: 20 }}
                      onClick={() => setSelectedVariant(v)}
                      title={v.color_name}
                    />
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              {isEyewear ? (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    setQuickViewProduct(null);
                    navigate(`/lenses?frame=${p.slug}${selectedVariant ? `&variant=${selectedVariant.id}` : ''}`);
                  }}
                >
                  Select Lenses &amp; Configure
                </button>
              ) : null}
              <button
                type="button"
                className={isEyewear ? 'btn btn-outline btn-full' : 'btn btn-primary btn-full'}
                onClick={async () => {
                  await addToCart({
                    product_id: p.id,
                    variant_id: selectedVariant?.id || null,
                    item_type: 'product',
                    quantity: 1,
                  });
                  setQuickViewProduct(null);
                }}
              >
                {isEyewear ? 'Add Frame Only to Bag' : 'Add to Bag'}
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                {p.tryon_supported ? (
                  <Link
                    to={`/virtual-try-on?frame=${p.slug}${selectedVariant ? `&variant=${selectedVariant.id}` : ''}`}
                    className="btn btn-outline btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setQuickViewProduct(null)}
                  >
                    <Camera size={14} /> Virtual Try-On
                  </Link>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => toggleWishlist(p.id)}
                >
                  <Heart size={14} fill={isWished ? '#b42318' : 'none'} color={isWished ? '#b42318' : 'currentColor'} />
                  {isWished ? 'Saved' : 'Wishlist'}
                </button>
                <Link
                  to={`/product/${p.slug}`}
                  className="btn btn-outline btn-sm"
                  onClick={() => setQuickViewProduct(null)}
                >
                  Full Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const { user, cart, wishlist, settings, setBagOpen, notify } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navDropdownOpen, setNavDropdownOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState('mens');
  const [mobileExpandedGroup, setMobileExpandedGroup] = useState('mens');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [footerEmail, setFooterEmail] = useState('');
  const searchRef = useRef(null);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const TIER_SUBITEMS = {
    mens: [
      { to: '/eyeglasses?category=mens-eyeglasses', label: "All Men's Eyeglasses", price: '27 styles (incl. Unisex)' },
      { to: '/eyeglasses?category=mens-eyeglasses&tier=Standard', label: 'Standard', price: 'C$ 139 CAD' },
      { to: '/eyeglasses?category=mens-eyeglasses&tier=Premium', label: 'Premium', price: 'C$ 215 CAD' },
      { to: '/eyeglasses?category=mens-eyeglasses&tier=Luxury', label: 'Luxury', price: 'C$ 269 – 369 CAD' },
    ],
    womens: [
      { to: '/eyeglasses?category=womens-eyeglasses', label: "All Women's Eyeglasses", price: '26 styles (incl. Unisex)' },
      { to: '/eyeglasses?category=womens-eyeglasses&tier=Standard', label: 'Standard', price: 'C$ 139 CAD' },
      { to: '/eyeglasses?category=womens-eyeglasses&tier=Premium', label: 'Premium', price: 'C$ 215 CAD' },
      { to: '/eyeglasses?category=womens-eyeglasses&tier=Luxury', label: 'Luxury', price: 'C$ 269 – 369 CAD' },
    ],
  };

  const EYEGLASSES_MENU_ITEMS = [
    { key: 'all', to: '/eyeglasses', label: 'All Eyeglasses', meta: '60 frames • Official CAD Rates' },
    {
      key: 'mens',
      to: '/eyeglasses?category=mens-eyeglasses',
      label: "Men's Eyeglasses",
      meta: 'Standard • Premium • Luxury',
      hasSubmenu: true,
    },
    {
      key: 'womens',
      to: '/eyeglasses?category=womens-eyeglasses',
      label: "Women's Eyeglasses",
      meta: 'Standard • Premium • Luxury',
      hasSubmenu: true,
    },
    {
      key: 'kids',
      to: '/eyeglasses?category=kids-eyeglasses',
      label: "Kids' Eyeglasses",
      meta: 'All Kids C$ 129 CAD',
    },
  ];

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/api/catalog/products?search=${encodeURIComponent(trimmed)}`);
        setSearchResults((res.products || []).slice(0, 5));
      } catch {
        setSearchResults([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNavDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchFocused(false);
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleFooterNewsletter = async (e) => {
    e.preventDefault();
    if (!footerEmail.trim()) return;
    try {
      const res = await apiRequest('/api/public/newsletter', {
        method: 'POST',
        body: { email: footerEmail.trim(), source: 'footer' },
      });
      setFooterEmail('');
      notify(res.message);
    } catch (err) {
      notify(err.message);
    }
  };

  const isAdmin = user && (user.role === 'admin' || user.role === 'super_admin');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 1. Announcement & Shipping Bar */}
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <span className="announcement-left">
            {settings.announcement_bar_text || 'A CLEARER WAY TO SHOP EYEWEAR MADE FOR CANADA'}
          </span>
          <div className="announcement-right">
            <span>Complimentary shipping over {formatCAD(settings.free_shipping_threshold_cad || 120)} &amp; Canadian prescription guarantee</span>
            <span>•</span>
            <span>{settings.currency_code || 'CAD'} {settings.currency_symbol || 'C$'}</span>
            <span>|</span>
            <Link to="/shipping-returns" style={{ textDecoration: 'underline' }}>
              Shipping &amp; Delivery
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Main Navigation & Search */}
      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="brand-wordmark" aria-label="EYEFINITY Home">
              {settings.brand_name || 'EYEFINITY'}
            </Link>
          </div>

          <nav className="nav-links" aria-label="Primary Navigation">
            <div
              ref={dropdownRef}
              style={{ position: 'relative' }}
              onMouseEnter={() => setNavDropdownOpen(true)}
              onMouseLeave={() => setNavDropdownOpen(false)}
            >
              <button
                type="button"
                className="nav-link"
                onClick={() => setNavDropdownOpen((v) => !v)}
                aria-expanded={navDropdownOpen}
                aria-haspopup="menu"
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: '6px 0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  font: 'inherit',
                }}
              >
                Eyeglasses
                <ChevronDown
                  size={14}
                  style={{
                    transform: navDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.18s ease',
                  }}
                />
              </button>

              {navDropdownOpen && (
                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: -12,
                    paddingTop: 10,
                    zIndex: 200,
                    minWidth: 520,
                  }}
                >
                  <div
                    style={{
                      background: '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      boxShadow: '0 18px 46px rgba(17, 24, 28, 0.14)',
                      padding: 10,
                      display: 'grid',
                      gridTemplateColumns: '245px 1fr',
                      gap: 10,
                      alignItems: 'stretch',
                    }}
                  >
                    {/* Left Primary Column: All, Men's (Dropdown), Women's (Dropdown), Kids' */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, borderRight: '1px solid var(--border)', paddingRight: 10 }}>
                      {EYEGLASSES_MENU_ITEMS.map((item) => {
                        const isActiveSub = item.hasSubmenu && activeSubmenu === item.key;
                        if (item.hasSubmenu) {
                          return (
                            <div
                              key={item.key}
                              onMouseEnter={() => setActiveSubmenu(item.key)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '9px 11px',
                                borderRadius: 7,
                                background: isActiveSub ? 'var(--bg-ivory)' : 'transparent',
                                border: isActiveSub ? '1px solid #cbd5e1' : '1px solid transparent',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                              onClick={() => setActiveSubmenu(item.key)}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>
                                  {item.label}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 1 }}>
                                  {item.meta}
                                </div>
                              </div>
                              <ChevronRight size={15} color={isActiveSub ? 'var(--accent)' : 'var(--ink-muted)'} />
                            </div>
                          );
                        }
                        return (
                          <Link
                            key={item.key}
                            to={item.to}
                            role="menuitem"
                            onClick={() => setNavDropdownOpen(false)}
                            style={{
                              display: 'block',
                              padding: '9px 11px',
                              borderRadius: 7,
                              transition: 'background 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'var(--bg-ivory)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent';
                            }}
                          >
                            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
                              {item.label}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 1 }}>
                              {item.meta}
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Right Nested Tier Sub-Dropdown for Men's or Women's (Standard / Premium / Luxury) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '2px 4px' }}>
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: 'var(--accent)',
                          padding: '4px 10px 6px',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        {activeSubmenu === 'womens' ? "Women's Tiers (Incl. Unisex)" : "Men's Tiers (Incl. Unisex)"}
                      </div>
                      {(TIER_SUBITEMS[activeSubmenu] || TIER_SUBITEMS.mens).map((sub) => (
                        <Link
                          key={sub.to}
                          to={sub.to}
                          role="menuitem"
                          onClick={() => setNavDropdownOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '9px 10px',
                            borderRadius: 6,
                            transition: 'background 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--bg-ivory)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                            {sub.label}
                          </span>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: 'var(--accent)',
                              background: '#eff8f6',
                              padding: '2px 8px',
                              borderRadius: 999,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {sub.price}
                          </span>
                        </Link>
                      ))}
                      <div style={{ marginTop: 'auto', padding: '8px 10px 2px', fontSize: 11, color: 'var(--ink-muted)' }}>
                        10% off first order • Multi-frame savings up to 60% off
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/virtual-try-on" className="nav-link">
              Virtual Try-On <span className="badge-live">LIVE FIT</span>
            </NavLink>
            <NavLink to="/our-story" className="nav-link">
              Our Story
            </NavLink>
            <NavLink to="/contact" className="nav-link">
              Contact
            </NavLink>
          </nav>

          <div className="header-actions">
            <div className="header-search" ref={searchRef}>
              <form onSubmit={handleSearchSubmit}>
                <Search size={14} className="header-search-icon" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search frames, Product ID, Model..."
                  aria-label="Search eyewear catalog"
                />
              </form>
              {searchFocused && searchResults.length > 0 && (
                <div className="search-dropdown">
                  {searchResults.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      className="search-dropdown-item"
                      onClick={() => setSearchFocused(false)}
                    >
                      <img
                        src={p.primary_image}
                        alt={p.name}
                        style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 3 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                          ID: {p.product_code || p.id} • {p.shape_name || p.category_name} • {formatCAD(p.price_cad)}
                        </div>
                      </div>
                    </Link>
                  ))}
                  <Link
                    to={`/shop?search=${encodeURIComponent(searchQuery)}`}
                    onClick={() => setSearchFocused(false)}
                    style={{
                      display: 'block',
                      padding: '10px 14px',
                      fontSize: 11.5,
                      fontWeight: 600,
                      textAlign: 'center',
                      color: 'var(--accent)',
                      background: 'var(--bg-ivory)',
                    }}
                  >
                    View all results for &ldquo;{searchQuery}&rdquo; &rarr;
                  </Link>
                </div>
              )}
            </div>

            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={18} />
              {wishlist.items.length > 0 && <span className="count-dot">{wishlist.items.length}</span>}
            </Link>

            <Link
              to={isAdmin ? '/admin' : user ? '/account' : '/login'}
              className="icon-btn"
              aria-label={isAdmin ? 'Admin Dashboard' : user ? 'Customer Account' : 'Sign In'}
              title={isAdmin ? 'Admin Dashboard' : user ? 'My Account' : 'Sign In'}
            >
              {isAdmin ? <ShieldCheck size={18} color="var(--accent)" /> : <User size={18} />}
            </Link>

            <button
              type="button"
              className="icon-btn bag-btn"
              onClick={() => setBagOpen(true)}
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={17} />
              <span className="bag-label">Bag</span>
              <span>({cart.itemCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div
            style={{
              background: '#fff',
              borderTop: '1px solid var(--border)',
              padding: '16px 20px 24px',
            }}
          >
            <form
              onSubmit={(e) => {
                handleSearchSubmit(e);
                setMobileMenuOpen(false);
              }}
              style={{ marginBottom: 16 }}
            >
              <input
                className="input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search frames, lenses, shapes..."
              />
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link
                to="/eyeglasses"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: 15, fontWeight: 600, padding: '6px 0', borderBottom: '1px solid var(--border)' }}
              >
                All Eyeglasses (60)
              </Link>

              {/* Expandable Men's & Women's Tier Dropdowns on Mobile */}
              {[
                { key: 'mens', label: "Men's Eyeglasses" },
                { key: 'womens', label: "Women's Eyeglasses" },
              ].map((grp) => {
                const open = mobileExpandedGroup === grp.key;
                return (
                  <div key={grp.key} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                    <button
                      type="button"
                      onClick={() => setMobileExpandedGroup(open ? '' : grp.key)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'none',
                        border: 0,
                        padding: '6px 0',
                        fontSize: 15,
                        fontWeight: 600,
                        color: 'var(--ink)',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{grp.label}</span>
                      <ChevronDown
                        size={16}
                        style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }}
                      />
                    </button>
                    {open && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0 6px 14px' }}>
                        {TIER_SUBITEMS[grp.key].map((sub) => (
                          <Link
                            key={sub.to}
                            to={sub.to}
                            onClick={() => setMobileMenuOpen(false)}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: 13.5,
                              color: 'var(--ink-body)',
                              padding: '4px 0',
                            }}
                          >
                            <span>{sub.label}</span>
                            <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{sub.price}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {[
                ['/eyeglasses?category=kids-eyeglasses', "Kids' Eyeglasses (All C$ 129)"],
                ['/virtual-try-on', 'Virtual Try-On (Live Fit)'],
                ['/frame-size-guide', 'Frame Size Guide'],
                ['/our-story', 'Our Story'],
                ['/contact', 'Contact'],
                [isAdmin ? '/admin' : user ? '/account' : '/login', isAdmin ? 'Admin Dashboard' : user ? 'My Account' : 'Sign In / Register'],
              ].map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ fontSize: 15, fontWeight: 500, padding: '6px 0', borderBottom: '1px solid var(--border)' }}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      {/* Complete 5-Column EYEFINITY Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-wordmark" style={{ marginBottom: 14 }}>
                {settings.brand_name || 'EYEFINITY'}
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginBottom: 16 }}>
                Canadian optical atelier crafting architectural frames and precision-surfaced prescription lenses
                designed for everyday clarity.
              </p>
              <div className="badge badge-teal">Designed in Toronto • Canada</div>
            </div>

            <div>
              <h2 className="footer-heading">EYEGLASSES</h2>
              <ul className="footer-list">
                <li><Link to="/eyeglasses">All Eyeglasses</Link></li>
                <li><Link to="/eyeglasses?category=mens-eyeglasses">Men&apos;s Eyeglasses</Link></li>
                <li><Link to="/eyeglasses?category=womens-eyeglasses">Women&apos;s Eyeglasses</Link></li>
                <li><Link to="/eyeglasses?category=kids-eyeglasses">Kids&apos; Eyeglasses</Link></li>
                <li><Link to="/eyeglasses?category=luxury-eyeglasses">Luxury Eyeglasses</Link></li>
                <li><Link to="/virtual-try-on">Virtual Try-On</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="footer-heading">OPTICAL GUIDES</h2>
              <ul className="footer-list">
                <li><Link to="/lens-guides">Complete Lens Guide</Link></li>
                <li><Link to="/lens-guides/single-vision">Single-Vision Lenses</Link></li>
                <li><Link to="/lens-guides/progressive">Progressive Lenses</Link></li>
                <li><Link to="/lens-guides/blue-light">Blue-Light Filtering</Link></li>
                <li><Link to="/lens-guides/photochromic">Photochromic Lenses</Link></li>
                <li><Link to="/frame-size-guide">Frame Size Guide</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="footer-heading">ATELIER &amp; CARE</h2>
              <ul className="footer-list">
                <li><Link to="/our-story">Our Story</Link></li>
                <li><Link to="/contact">Contact Concierge</Link></li>
                <li><Link to="/shipping-returns">Shipping &amp; Returns</Link></li>
                <li><Link to="/account">My Account &amp; Orders</Link></li>
                <li><Link to="/wishlist">Saved Wishlist</Link></li>
                <li><Link to="/admin">Admin Portal</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="footer-heading">ATELIER DISPATCHES</h2>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 0, marginBottom: 12 }}>
                Seasonal frame releases, optical care insights, and Canadian atelier previews.
              </p>
              <form onSubmit={handleFooterNewsletter} style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                <input
                  type="email"
                  required
                  className="input"
                  style={{ minHeight: 40, fontSize: 13 }}
                  placeholder="Email address"
                  value={footerEmail}
                  onChange={(e) => setFooterEmail(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Join
                </button>
              </form>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginBottom: 10 }}>
                {settings.currency_code || 'CAD'} ({settings.currency_symbol || 'C$'}) • Canada
              </div>
              <div className="payment-pills" aria-label="Supported payment methods once gateway is activated">
                {['VISA', 'MASTERCARD', 'AMEX', 'APPLE PAY', 'INTERAC'].map((pm) => (
                  <span key={pm} className="payment-pill">{pm}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} EYEFINITY Optical Atelier. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/terms">Terms &amp; Conditions</Link>
              <Link to="/shipping-returns">Shipping &amp; Returns</Link>
            </div>
          </div>
        </div>
      </footer>

      <BagDrawer />
      <QuickViewModal />
      <FloatingWhatsApp />
    </div>
  );
}
