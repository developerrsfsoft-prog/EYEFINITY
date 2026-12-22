import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Edit3,
  FileText,
  Glasses,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Package,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import AdminAnalytics from '../components/AdminAnalytics';

const EMPTY_PRODUCT = {
  sku: '',
  name: '',
  category_id: 1,
  frame_shape_id: 1,
  product_type: 'eyeglasses',
  subtitle: '',
  description: '',
  material: 'Italian Bio-Acetate',
  price_cad: 139,
  badge: '',
  lens_width_mm: 51,
  bridge_width_mm: 19,
  temple_length_mm: 145,
  frame_width_mm: 138,
  fit_category: 'Medium',
  is_featured: false,
  is_visible: true,
  is_placeholder: true,
  tryon_supported: true,
  tryon_style_key: 'rectangle',
  tryon_color_hex: '#191C1F',
  primary_image_url: '/assets/images/frame-rowan.jpg',
  variants: [
    { color_name: 'Matte Onyx', color_hex: '#191C1F', sku_suffix: 'BLK', is_default: true },
    { color_name: 'Warm Tortoise', color_hex: '#5C3A21', sku_suffix: 'TOR', is_default: false },
  ],
};

const SECTION_IMAGE_FIELD = {
  hero: 'hero_image',
  virtual_tryon_promo: 'preview_image',
  lens_studio: 'image_url',
  lens_replacement_banner: 'image_url',
};

export default function AdminDashboardPage() {
  const { user, authLoading, login, logout, refreshSettings, notify } = useApp();
  const [tab, setTab] = useState('dashboard');

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');

  // Loaded Admin Data
  const [dash, setDash] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [lensTypes, setLensTypes] = useState([]);
  const [lensCoatings, setLensCoatings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [lensReps, setLensReps] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [sections, setSections] = useState([]);
  const [settingsList, setSettingsList] = useState([]);
  const [settingsDraft, setSettingsDraft] = useState({});
  const [contactMessages, setContactMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);

  // Product Form Modal
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [uploadingKey, setUploadingKey] = useState('');

  const isAdmin = user && (user.role === 'admin' || user.role === 'super_admin');

  const loadAllAdmin = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [
        dRes,
        pRes,
        cRes,
        sRes,
        lRes,
        oRes,
        rxRes,
        lrRes,
        cuRes,
        cmsRes,
        setRes,
        msgRes,
        subRes,
      ] = await Promise.all([
        apiRequest('/api/admin/dashboard'),
        apiRequest('/api/admin/products'),
        apiRequest('/api/catalog/categories'),
        apiRequest('/api/catalog/shapes'),
        apiRequest('/api/catalog/lenses'),
        apiRequest('/api/admin/orders'),
        apiRequest('/api/admin/prescriptions'),
        apiRequest('/api/admin/lens-replacements'),
        apiRequest('/api/admin/customers'),
        apiRequest('/api/admin/homepage-sections'),
        apiRequest('/api/admin/settings'),
        apiRequest('/api/admin/contact-messages'),
        apiRequest('/api/admin/newsletter-subscribers'),
      ]);
      setDash(dRes);
      setProducts(pRes.products || []);
      setCategories(cRes.categories || []);
      setShapes(sRes.shapes || []);
      setLensTypes(lRes.lensTypes || []);
      setLensCoatings(lRes.lensCoatings || []);
      setOrders(oRes.orders || []);
      setPrescriptions(rxRes.prescriptions || []);
      setLensReps(lrRes.requests || []);
      setCustomers(cuRes.customers || []);
      setSections(cmsRes.sections || []);
      setSettingsList(setRes.settings || []);
      setContactMessages(msgRes.messages || []);
      setSubscribers(subRes.subscribers || []);
      const draft = {};
      for (const row of setRes.settings || []) {
        draft[row.setting_key] = row.setting_value;
      }
      setSettingsDraft(draft);
    } catch (err) {
      notify(err.message);
    }
  }, [isAdmin, notify]);

  useEffect(() => {
    if (isAdmin) loadAllAdmin();
  }, [isAdmin, loadAllAdmin]);

  const uploadAdminImage = async (file, keyLabel = 'upload') => {
    if (!file) return null;
    setUploadingKey(keyLabel);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      notify('Image uploaded successfully.');
      return res.image_url;
    } catch (err) {
      notify(err.message);
      return null;
    } finally {
      setUploadingKey('');
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginErr('');
    try {
      const logged = await login(loginEmail, loginPass);
      if (logged.role !== 'admin' && logged.role !== 'super_admin') {
        setLoginErr('This account does not have administrator privileges.');
      }
    } catch (err) {
      setLoginErr(err.message);
    }
  };

  if (authLoading) {
    return <div className="container section" style={{ textAlign: 'center' }}>Checking admin session...</div>;
  }

  if (!isAdmin) {
    return (
      <>
        <SeoHead title="Admin Portal Login" description="EYEFINITY Store Administrator Login" canonicalPath="/admin" />
        <section className="section-sm section-ivory">
          <div className="container" style={{ maxWidth: 460 }}>
            <div className="card-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <ShieldCheck size={20} color="var(--accent)" />
                <span className="eyebrow">EYEFINITY ADMIN PORTAL</span>
              </div>
              <h1 className="h-card" style={{ fontSize: '1.85rem', marginBottom: 14 }}>
                Administrator Sign In
              </h1>
              {loginErr && <div className="alert alert-error">{loginErr}</div>}
              <form onSubmit={handleAdminLogin}>
                <div className="field">
                  <label htmlFor="adm-email">Admin Email</label>
                  <input
                    id="adm-email"
                    type="email"
                    className="input"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="adm-pass">Password</label>
                  <input
                    id="adm-pass"
                    type="password"
                    className="input"
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full">
                  Sign In to Dashboard
                </button>
              </form>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Product Handlers
  const openCreateProduct = () => {
    setEditingProd('new');
    setProdForm({
      ...EMPTY_PRODUCT,
      category_id: categories[0]?.id || 1,
      frame_shape_id: shapes[0]?.id || 1,
    });
  };

  const openEditProduct = (p) => {
    setEditingProd(p.id);
    setProdForm({
      sku: p.sku,
      name: p.name,
      category_id: p.category_id,
      frame_shape_id: p.frame_shape_id || '',
      product_type: p.product_type,
      subtitle: p.subtitle || '',
      description: p.description || '',
      material: p.material || '',
      price_cad: Number(p.price_cad),
      badge: p.badge || '',
      lens_width_mm: p.lens_width_mm || '',
      bridge_width_mm: p.bridge_width_mm || '',
      temple_length_mm: p.temple_length_mm || '',
      frame_width_mm: p.frame_width_mm || '',
      fit_category: p.fit_category || 'Medium',
      is_featured: Boolean(p.is_featured),
      is_visible: Boolean(p.is_visible),
      is_placeholder: Boolean(p.is_placeholder),
      tryon_supported: Boolean(p.tryon_supported),
      tryon_style_key: p.tryon_style_key || 'rectangle',
      tryon_color_hex: p.tryon_color_hex || '#191C1F',
      primary_image_url: p.primary_image || '',
      variants: (p.variants || []).length
        ? p.variants.map((v) => ({
            color_name: v.color_name,
            color_hex: v.color_hex,
            sku_suffix: v.sku_suffix || '',
            is_default: Boolean(v.is_default),
          }))
        : [{ color_name: 'Matte Onyx', color_hex: '#191C1F', sku_suffix: 'BLK', is_default: true }],
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      category_id: Number(prodForm.category_id),
      frame_shape_id: prodForm.frame_shape_id ? Number(prodForm.frame_shape_id) : null,
      price_cad: Number(prodForm.price_cad),
      lens_width_mm: prodForm.lens_width_mm ? Number(prodForm.lens_width_mm) : null,
      bridge_width_mm: prodForm.bridge_width_mm ? Number(prodForm.bridge_width_mm) : null,
      temple_length_mm: prodForm.temple_length_mm ? Number(prodForm.temple_length_mm) : null,
      frame_width_mm: prodForm.frame_width_mm ? Number(prodForm.frame_width_mm) : null,
      variants: (prodForm.variants || []).filter((v) => v.color_name.trim()),
    };
    try {
      if (editingProd === 'new') {
        await apiRequest('/api/admin/products', { method: 'POST', body: payload });
        notify('Product created and live on storefront.');
      } else {
        await apiRequest(`/api/admin/products/${editingProd}`, { method: 'PUT', body: payload });
        notify('Product updated and live on storefront.');
      }
      setEditingProd(null);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete product "${name}" permanently?`)) return;
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
      notify('Product deleted.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUploadProductRowImage = async (productId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('is_primary', 'true');
    try {
      await apiRequest(`/api/admin/products/${productId}/images`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      notify('Product photo updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateOrder = async (orderId, patch) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, { method: 'PATCH', body: patch });
      notify('Order updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateRx = async (rxId, status) => {
    try {
      await apiRequest(`/api/admin/prescriptions/${rxId}`, {
        method: 'PATCH',
        body: { status },
      });
      notify('Prescription status updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateLensRep = async (id, patch) => {
    try {
      await apiRequest(`/api/admin/lens-replacements/${id}`, { method: 'PATCH', body: patch });
      notify('Lens replacement request updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveCategory = async (cat) => {
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, {
        method: 'PUT',
        body: {
          name: cat.name,
          description: cat.description,
          badge_text: cat.badge_text,
          starting_price_cad: Number(cat.starting_price_cad || 0),
          image_url: cat.image_url,
        },
      });
      notify(`Collection "${cat.name}" saved.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveSection = async (sec) => {
    try {
      await apiRequest(`/api/admin/homepage-sections/${sec.section_key}`, {
        method: 'PUT',
        body: {
          eyebrow: sec.eyebrow,
          title: sec.title,
          subtitle: sec.subtitle,
          content: sec.content || {},
          is_visible: Boolean(sec.is_visible),
        },
      });
      notify(`Updated homepage section "${sec.section_key}".`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: { settings: settingsDraft },
      });
      await refreshSettings();
      notify('Store settings saved to SQLite.');
    } catch (err) {
      notify(err.message);
    }
  };

  const navTabs = [
    ['dashboard', 'Overview', LayoutDashboard],
    ['products', `Products (${products.length})`, Glasses],
    ['orders', `Orders (${orders.length})`, Package],
    ['prescriptions', `Prescriptions (${prescriptions.length})`, FileText],
    ['lens_rep', `Lens Replacements (${lensReps.length})`, RefreshCw],
    ['customers', `Customers (${customers.length})`, Users],
    ['cms', 'Homepage CMS & Media', LayoutTemplate],
    ['inbox', `Inbox & Newsletter (${contactMessages.length})`, Mail],
    ['settings', 'Store Settings', Settings],
  ];

  return (
    <>
      <SeoHead title="Admin Dashboard" description="EYEFINITY E-Commerce Management Console" canonicalPath="/admin" />

      <section className="section-sm section-dark" style={{ padding: '26px 0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span className="eyebrow">EYEFINITY MANAGEMENT CONSOLE</span>
            <h1 className="h-card" style={{ color: '#fff', fontSize: '1.75rem', marginTop: 4 }}>
              Atelier Operations, Media &amp; Dynamic CMS
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button type="button" className="btn btn-dark-outline btn-sm" onClick={loadAllAdmin}>
              <RefreshCw size={13} /> Refresh
            </button>
            <button type="button" className="btn btn-white btn-sm" onClick={logout}>
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="section-sm section-ivory">
        <div className="container">
          {/* Tab Navigation */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
            {navTabs.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setTab(key)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {/* 1. DASHBOARD OVERVIEW WITH LIVE ANIMATED GRAPHS */}
          {tab === 'dashboard' && dash && (
            <div className="admin-tab-panel" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <AdminAnalytics stats={dash.stats} analytics={dash.analytics} />

              <div className="grid-2" style={{ gap: 24 }}>
                <div className="card-box admin-chart-card">
                  <h2 className="h-card" style={{ marginBottom: 14 }}>Recent Orders</h2>
                  {dash.recentOrders.length === 0 ? (
                    <p style={{ color: 'var(--ink-muted)' }}>No orders recorded yet.</p>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Status</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dash.recentOrders.map((o) => (
                            <tr key={o.id}>
                              <td><strong>{o.order_number}</strong></td>
                              <td>{o.customer_name}</td>
                              <td><span className="badge badge-teal">{o.order_status.replace(/_/g, ' ')}</span></td>
                              <td>{formatCAD(o.total_cad)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="card-box admin-chart-card">
                  <h2 className="h-card" style={{ marginBottom: 14 }}>Recent Concierge Inquiries</h2>
                  {dash.recentMessages.length === 0 ? (
                    <p style={{ color: 'var(--ink-muted)' }}>No contact inquiries yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {dash.recentMessages.map((m) => (
                        <div key={m.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 4, fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{m.subject}</strong>
                            <span className="badge">{m.status}</span>
                          </div>
                          <div style={{ color: 'var(--ink-muted)', fontSize: 12 }}>{m.full_name} ({m.email})</div>
                          <p style={{ margin: '6px 0 0' }}>{m.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCT MANAGEMENT WITH DIRECT IMAGE UPLOAD & COLOR VARIANTS */}
          {tab === 'products' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 className="h-card">Catalog Products ({products.length})</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProduct}>
                  <Plus size={14} /> Add Product
                </button>
              </div>

              {editingProd !== null && (
                <form onSubmit={handleSaveProduct} className="card-box" style={{ marginBottom: 24, border: '1.5px solid var(--accent)' }}>
                  <h3 className="h-card" style={{ marginBottom: 16 }}>
                    {editingProd === 'new' ? 'Create New Product' : `Edit Product #${editingProd}`}
                  </h3>

                  {/* Live Image Upload & Preview Panel */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 18,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      padding: 16,
                      background: 'var(--bg-ivory)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      marginBottom: 18,
                    }}
                  >
                    <img
                      src={prodForm.primary_image_url || '/assets/images/frame-rowan.jpg'}
                      alt="Product preview"
                      style={{
                        width: 140,
                        height: 96,
                        objectFit: 'cover',
                        borderRadius: 4,
                        background: '#fff',
                        border: '1px solid var(--border)',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <span className="eyebrow" style={{ marginBottom: 6 }}>PRODUCT IMAGE (UPLOAD OR URL)</span>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                        <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                          <Upload size={14} />{' '}
                          {uploadingKey === 'product_form' ? 'Uploading...' : 'Upload Image File'}
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            style={{ display: 'none' }}
                            onChange={async (e) => {
                              const url = await uploadAdminImage(e.target.files?.[0], 'product_form');
                              if (url) setProdForm((prev) => ({ ...prev, primary_image_url: url }));
                            }}
                          />
                        </label>
                        <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          JPG, PNG, or WebP (max 5 MB)
                        </span>
                      </div>
                      <input
                        className="input"
                        style={{ minHeight: 36, fontSize: 12.5 }}
                        placeholder="Or enter image URL (/assets/images/... or /uploads/products/...)"
                        value={prodForm.primary_image_url}
                        onChange={(e) => setProdForm({ ...prodForm, primary_image_url: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid-3" style={{ gap: 12 }}>
                    <div className="field">
                      <label>SKU *</label>
                      <input className="input" required value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Product Name *</label>
                      <input className="input" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Price (CAD) *</label>
                      <input type="number" step="0.01" className="input" required value={prodForm.price_cad} onChange={(e) => setProdForm({ ...prodForm, price_cad: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Category</label>
                      <select className="select" value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label>Frame Shape</label>
                      <select className="select" value={prodForm.frame_shape_id} onChange={(e) => setProdForm({ ...prodForm, frame_shape_id: e.target.value })}>
                        <option value="">None (Accessory)</option>
                        {shapes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label>Product Type</label>
                      <select className="select" value={prodForm.product_type} onChange={(e) => setProdForm({ ...prodForm, product_type: e.target.value })}>
                        <option value="eyeglasses">Eyeglasses</option>
                        <option value="sunglasses">Sunglasses</option>
                        <option value="accessory">Accessory</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Material</label>
                      <input className="input" value={prodForm.material} onChange={(e) => setProdForm({ ...prodForm, material: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Badge</label>
                      <input className="input" placeholder="BESTSELLER, NEW ARRIVAL..." value={prodForm.badge} onChange={(e) => setProdForm({ ...prodForm, badge: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Virtual Try-On Silhouette</label>
                      <select className="select" value={prodForm.tryon_style_key} onChange={(e) => setProdForm({ ...prodForm, tryon_style_key: e.target.value })}>
                        <option value="rectangle">Rectangle Optical</option>
                        <option value="square">Soft Square Optical</option>
                        <option value="round">Round Titanium Optical</option>
                        <option value="oval">Oval Optical</option>
                        <option value="cat-eye">Cat-Eye Optical</option>
                        <option value="sun-square">Square Sunglasses</option>
                        <option value="sun-round">Round Sunglasses</option>
                        <option value="sun-cateye">Cat-Eye Sunglasses</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Lens Width (mm)</label>
                      <input type="number" className="input" value={prodForm.lens_width_mm} onChange={(e) => setProdForm({ ...prodForm, lens_width_mm: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Bridge (mm)</label>
                      <input type="number" className="input" value={prodForm.bridge_width_mm} onChange={(e) => setProdForm({ ...prodForm, bridge_width_mm: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Temple (mm)</label>
                      <input type="number" className="input" value={prodForm.temple_length_mm} onChange={(e) => setProdForm({ ...prodForm, temple_length_mm: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Subtitle</label>
                    <input className="input" value={prodForm.subtitle} onChange={(e) => setProdForm({ ...prodForm, subtitle: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Description</label>
                    <textarea className="textarea" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} />
                  </div>

                  {/* Color Variants Manager */}
                  <div style={{ padding: 14, background: 'var(--bg-ivory)', border: '1px solid var(--border)', borderRadius: 4, marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span className="eyebrow">FRAME COLOR SWATCHES ({prodForm.variants?.length || 0})</span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          setProdForm((prev) => ({
                            ...prev,
                            variants: [
                              ...(prev.variants || []),
                              { color_name: 'Deep Pine', color_hex: '#183C38', sku_suffix: 'NEW', is_default: false },
                            ],
                          }))
                        }
                      >
                        <Plus size={13} /> Add Swatch
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(prodForm.variants || []).map((v, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="color"
                            value={v.color_hex}
                            onChange={(e) => {
                              const next = [...prodForm.variants];
                              next[idx] = { ...v, color_hex: e.target.value };
                              setProdForm({ ...prodForm, variants: next });
                            }}
                            style={{ width: 38, height: 36, border: '1px solid var(--border)', padding: 2 }}
                          />
                          <input
                            className="input"
                            style={{ flex: 1, minHeight: 36, minWidth: 150 }}
                            placeholder="Color name (e.g. Matte Onyx)"
                            value={v.color_name}
                            onChange={(e) => {
                              const next = [...prodForm.variants];
                              next[idx] = { ...v, color_name: e.target.value };
                              setProdForm({ ...prodForm, variants: next });
                            }}
                          />
                          <input
                            className="input"
                            style={{ width: 90, minHeight: 36 }}
                            placeholder="SKU"
                            value={v.sku_suffix}
                            onChange={(e) => {
                              const next = [...prodForm.variants];
                              next[idx] = { ...v, sku_suffix: e.target.value };
                              setProdForm({ ...prodForm, variants: next });
                            }}
                          />
                          {prodForm.variants.length > 1 && (
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() =>
                                setProdForm({
                                  ...prodForm,
                                  variants: prodForm.variants.filter((_, i) => i !== idx),
                                })
                              }
                            >
                              <Trash2 size={14} color="var(--danger)" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 16, fontSize: 13 }}>
                    <label><input type="checkbox" checked={prodForm.is_visible} onChange={(e) => setProdForm({ ...prodForm, is_visible: e.target.checked })} /> Visible on Storefront</label>
                    <label><input type="checkbox" checked={prodForm.is_featured} onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })} /> Featured on Homepage</label>
                    <label><input type="checkbox" checked={prodForm.tryon_supported} onChange={(e) => setProdForm({ ...prodForm, tryon_supported: e.target.checked })} /> Virtual Try-On Supported</label>
                    <label><input type="checkbox" checked={prodForm.is_placeholder} onChange={(e) => setProdForm({ ...prodForm, is_placeholder: e.target.checked })} /> Placeholder Item Flag</label>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={14} /> Save Product</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingProd(null)}>Cancel</button>
                  </div>
                </form>
              )}

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Product / SKU</th>
                      <th>Category / Shape</th>
                      <th>Measurements</th>
                      <th>Price (CAD)</th>
                      <th>Visibility</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <img src={p.primary_image} alt={p.name} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 3, background: '#fff' }} />
                        </td>
                        <td>
                          <strong>{p.name}</strong>
                          <div className="mono-spec">{p.sku} • {(p.variants || []).length} swatches</div>
                        </td>
                        <td>
                          {p.category_name}
                          {p.shape_name ? ` • ${p.shape_name}` : ''}
                        </td>
                        <td className="mono-spec">{p.measurement_code}</td>
                        <td><strong>{formatCAD(p.price_cad)}</strong></td>
                        <td>
                          <span className={p.is_visible ? 'badge badge-teal' : 'badge'}>
                            {p.is_visible ? 'Visible' : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <button type="button" className="icon-btn" onClick={() => openEditProduct(p)} title="Edit Product">
                              <Edit3 size={15} />
                            </button>
                            <label className="icon-btn" title="Quick Upload New Product Image" style={{ cursor: 'pointer' }}>
                              <Upload size={15} />
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                style={{ display: 'none' }}
                                onChange={(e) => handleUploadProductRowImage(p.id, e.target.files?.[0])}
                              />
                            </label>
                            <button type="button" className="icon-btn" onClick={() => handleDeleteProduct(p.id, p.name)} title="Delete Product">
                              <Trash2 size={15} color="var(--danger)" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. ORDER MANAGEMENT */}
          {tab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {orders.length === 0 ? (
                <div className="card-box">No orders placed yet.</div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="card-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--border)', marginBottom: 14 }}>
                      <div>
                        <strong style={{ fontSize: 16 }}>{o.order_number}</strong> — {o.customer_name} ({o.customer_email})
                        <div className="mono-spec">
                          {o.created_at} • Ship to: {o.shipping_address?.city}, {o.shipping_address?.province} {o.shipping_address?.postal_code}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className={o.payment_method === 'cod' ? 'badge badge-teal' : 'badge'}>
                          {o.payment_method === 'cod' ? 'CASH ON DELIVERY' : 'ONLINE PAYMENT'}
                        </span>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 36, fontSize: 12.5 }}
                          value={o.payment_status}
                          onChange={(e) => handleUpdateOrder(o.id, { payment_status: e.target.value })}
                          title="Payment Status"
                        >
                          {[
                            'unpaid',
                            'pending_gateway_configuration',
                            'authorized',
                            'paid',
                            'refunded',
                          ].map((ps) => (
                            <option key={ps} value={ps}>Pay: {ps.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 36, fontSize: 12.5 }}
                          value={o.order_status}
                          onChange={(e) => handleUpdateOrder(o.id, { order_status: e.target.value })}
                          title="Fulfillment Status"
                        >
                          {[
                            'received_pending_payment',
                            'awaiting_prescription',
                            'in_optical_lab',
                            'quality_inspection',
                            'shipped',
                            'delivered',
                            'cancelled',
                          ].map((st) => (
                            <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                        <strong>{formatCAD(o.total_cad)}</strong>
                      </div>
                    </div>

                    {o.items.map((item) => (
                      <div key={item.id} style={{ padding: '10px 12px', background: 'var(--bg-ivory)', borderRadius: 4, marginBottom: 8, fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                          <div>
                            <strong>{item.title}</strong> &times; {item.quantity} {item.variant_name ? `(${item.variant_name})` : ''}
                            {item.lens_type_name && <div style={{ color: 'var(--accent)' }}>Lens: {item.lens_type_name}</div>}
                            {item.lens_coatings?.length > 0 && (
                              <div>Coatings: {item.lens_coatings.map((c) => c.name).join(', ')}</div>
                            )}
                            {item.od_sph && (
                              <div className="mono-spec" style={{ marginTop: 4 }}>
                                Rx: OD {item.od_sph}/{item.od_cyl || '0'}×{item.od_axis || '-'} | OS {item.os_sph}/{item.os_cyl || '0'}×{item.os_axis || '-'} | PD {item.pd_single || `${item.pd_right}/${item.pd_left}`}
                              </div>
                            )}
                          </div>
                          {item.prescription_id && item.rx_filename && (
                            <a
                              href={`/api/prescriptions/${item.prescription_id}/file`}
                              className="btn btn-outline btn-sm"
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Download size={13} /> Download Private Rx ({item.rx_filename})
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. PRESCRIPTIONS REVIEW QUEUE */}
          {tab === 'prescriptions' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Patient / Method</th>
                    <th>Optical Values / File</th>
                    <th>Status</th>
                    <th>Vault File</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((rx) => (
                    <tr key={rx.id}>
                      <td>#{rx.id}</td>
                      <td>
                        <strong>{rx.patient_name || rx.customer_email || 'Guest'}</strong>
                        <div className="mono-spec">{rx.submission_method} • {String(rx.created_at).slice(0, 10)}</div>
                      </td>
                      <td style={{ fontSize: 12.5 }}>
                        {rx.od_sph
                          ? `OD ${rx.od_sph}/${rx.od_cyl || '0'} | OS ${rx.os_sph}/${rx.os_cyl || '0'} | PD ${rx.pd_single || `${rx.pd_right}/${rx.pd_left}`}`
                          : rx.original_filename || rx.notes}
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 34, fontSize: 12 }}
                          value={rx.status}
                          onChange={(e) => handleUpdateRx(rx.id, e.target.value)}
                        >
                          {['pending_upload', 'pending_review', 'verified', 'clarification_needed', 'rejected'].map((st) => (
                            <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {rx.has_file ? (
                          <a href={`/api/prescriptions/${rx.id}/file`} className="btn btn-outline btn-sm">
                            <Download size={13} /> Secure Download
                          </a>
                        ) : (
                          <span className="mono-spec">No file</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. LENS REPLACEMENT QUEUE */}
          {tab === 'lens_rep' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Customer</th>
                    <th>Existing Frame</th>
                    <th>Lens Build</th>
                    <th>Compatibility Review</th>
                    <th>Workflow Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lensReps.map((lr) => (
                    <tr key={lr.id}>
                      <td><strong>{lr.request_number}</strong></td>
                      <td>
                        {lr.customer_name}
                        <div className="mono-spec">{lr.customer_email}</div>
                      </td>
                      <td>
                        <strong>{lr.frame_brand} {lr.frame_model}</strong>
                        <div className="mono-spec">{lr.frame_material} • {lr.frame_type} • {lr.frame_condition}</div>
                      </td>
                      <td>
                        {lr.lens_type_name}
                        <div className="mono-spec">Est. {formatCAD(lr.estimated_total_cad)}</div>
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 34, fontSize: 12 }}
                          value={lr.compatibility_status}
                          onChange={(e) => handleUpdateLensRep(lr.id, { compatibility_status: e.target.value })}
                        >
                          <option value="pending_lab_inspection">Pending Lab Inspection</option>
                          <option value="compatible">Compatible</option>
                          <option value="requires_optician_call">Requires Optician Call</option>
                          <option value="incompatible">Incompatible</option>
                        </select>
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 34, fontSize: 12 }}
                          value={lr.status}
                          onChange={(e) => handleUpdateLensRep(lr.id, { status: e.target.value })}
                        >
                          {['submitted', 'awaiting_frame', 'lab_inspection', 'in_production', 'completed', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. CUSTOMERS */}
          {tab === 'customers' && (
            <div className="grid-2" style={{ gap: 24, alignItems: 'start' }}>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Orders</th>
                      <th>Lifetime (CAD)</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.user_id}>
                        <td>
                          <strong>{c.first_name} {c.last_name}</strong>
                          <div className="mono-spec">{c.email}</div>
                        </td>
                        <td>{c.order_count}</td>
                        <td>{formatCAD(c.lifetime_value_cad)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              const detail = await apiRequest(`/api/admin/customers/${c.user_id}`);
                              setSelectedCustomer(detail);
                            }}
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card-box">
                {selectedCustomer ? (
                  <div>
                    <span className="eyebrow">CUSTOMER PROFILE</span>
                    <h3 className="h-card" style={{ margin: '6px 0 12px' }}>
                      {selectedCustomer.customer.first_name} {selectedCustomer.customer.last_name}
                    </h3>
                    <div style={{ fontSize: 13.5, marginBottom: 16 }}>
                      <div>Email: {selectedCustomer.customer.email}</div>
                      <div>Phone: {selectedCustomer.customer.phone || '—'}</div>
                      <div>Preferred PD: {selectedCustomer.customer.preferred_pd || '—'}</div>
                    </div>
                    <strong style={{ display: 'block', marginBottom: 8 }}>Order History ({selectedCustomer.orders.length})</strong>
                    {selectedCustomer.orders.map((o) => (
                      <div key={o.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 4, marginBottom: 8, fontSize: 13 }}>
                        <strong>{o.order_number}</strong> • {formatCAD(o.total_cad)} • {o.order_status}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--ink-muted)', margin: 0 }}>Select a customer to view profile details and order history.</p>
                )}
              </div>
            </div>
          )}

          {/* 7. HOMEPAGE CMS, COLLECTIONS & LENS PRICING (WITH IMAGE UPLOADS!) */}
          {tab === 'cms' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Curated Collections Editor */}
              <div className="card-box">
                <span className="eyebrow">DYNAMIC HOMEPAGE COLLECTIONS</span>
                <h2 className="h-card" style={{ margin: '6px 0 16px' }}>Curated Collections &amp; Cover Images</h2>
                <div className="grid-2" style={{ gap: 16 }}>
                  {categories.map((cat, idx) => (
                    <div key={cat.id} style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 4, background: 'var(--bg-ivory)' }}>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
                        <img
                          src={cat.image_url || '/assets/images/collection-optical.jpg'}
                          alt={cat.name}
                          style={{ width: 84, height: 64, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }}
                        />
                        <div style={{ flex: 1 }}>
                          <strong>{cat.name}</strong>
                          <div style={{ marginTop: 6 }}>
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                              <ImageIcon size={13} />{' '}
                              {uploadingKey === `cat_${cat.id}` ? 'Uploading...' : 'Change Image'}
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                style={{ display: 'none' }}
                                onChange={async (e) => {
                                  const url = await uploadAdminImage(e.target.files?.[0], `cat_${cat.id}`);
                                  if (url) {
                                    const next = [...categories];
                                    next[idx] = { ...cat, image_url: url };
                                    setCategories(next);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="grid-2" style={{ gap: 8 }}>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Name</label>
                          <input
                            className="input"
                            value={cat.name}
                            onChange={(e) => {
                              const next = [...categories];
                              next[idx] = { ...cat, name: e.target.value };
                              setCategories(next);
                            }}
                          />
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Badge / Starting CAD</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              className="input"
                              value={cat.badge_text || ''}
                              onChange={(e) => {
                                const next = [...categories];
                                next[idx] = { ...cat, badge_text: e.target.value };
                                setCategories(next);
                              }}
                            />
                            <input
                              type="number"
                              className="input"
                              style={{ width: 84 }}
                              value={cat.starting_price_cad || 0}
                              onChange={(e) => {
                                const next = [...categories];
                                next[idx] = { ...cat, starting_price_cad: e.target.value };
                                setCategories(next);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="field" style={{ marginBottom: 10 }}>
                        <label>Description</label>
                        <input
                          className="input"
                          value={cat.description || ''}
                          onChange={(e) => {
                            const next = [...categories];
                            next[idx] = { ...cat, description: e.target.value };
                            setCategories(next);
                          }}
                        />
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveCategory(categories[idx])}>
                        <Save size={13} /> Save Collection
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Homepage Sections CMS with Banner Image Uploads */}
              <div className="card-box">
                <span className="eyebrow">LIVE HOMEPAGE SECTIONS</span>
                <h2 className="h-card" style={{ margin: '6px 0 16px' }}>Homepage Banners, Copy &amp; Section Images</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {sections.map((sec, idx) => {
                    const imgKey = SECTION_IMAGE_FIELD[sec.section_key];
                    const secImgUrl = imgKey ? sec.content?.[imgKey] : null;
                    return (
                      <div key={sec.section_key} style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 4, background: 'var(--bg-ivory)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <span className="eyebrow">{sec.section_key.replace(/_/g, ' ')}</span>
                          <label style={{ fontSize: 12.5 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(sec.is_visible)}
                              onChange={(e) => {
                                const next = [...sections];
                                next[idx] = { ...sec, is_visible: e.target.checked };
                                setSections(next);
                              }}
                            />{' '}
                            Visible on Homepage
                          </label>
                        </div>

                        {imgKey && (
                          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
                            <img
                              src={secImgUrl || '/assets/images/hero-portrait.jpg'}
                              alt={sec.title}
                              style={{ width: 120, height: 74, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }}
                            />
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                              <Upload size={13} />{' '}
                              {uploadingKey === `sec_${sec.section_key}` ? 'Uploading...' : 'Upload New Section Image'}
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                style={{ display: 'none' }}
                                onChange={async (e) => {
                                  const url = await uploadAdminImage(e.target.files?.[0], `sec_${sec.section_key}`);
                                  if (url) {
                                    const next = [...sections];
                                    next[idx] = {
                                      ...sec,
                                      content: { ...(sec.content || {}), [imgKey]: url },
                                    };
                                    setSections(next);
                                  }
                                }}
                              />
                            </label>
                            <input
                              className="input"
                              style={{ flex: 1, minHeight: 36, minWidth: 200, fontSize: 12 }}
                              value={secImgUrl || ''}
                              onChange={(e) => {
                                const next = [...sections];
                                next[idx] = {
                                  ...sec,
                                  content: { ...(sec.content || {}), [imgKey]: e.target.value },
                                };
                                setSections(next);
                              }}
                            />
                          </div>
                        )}

                        <div className="grid-2" style={{ gap: 10 }}>
                          <div className="field" style={{ marginBottom: 8 }}>
                            <label>Eyebrow</label>
                            <input
                              className="input"
                              value={sec.eyebrow || ''}
                              onChange={(e) => {
                                const next = [...sections];
                                next[idx] = { ...sec, eyebrow: e.target.value };
                                setSections(next);
                              }}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 8 }}>
                            <label>Headline Title</label>
                            <input
                              className="input"
                              value={sec.title || ''}
                              onChange={(e) => {
                                const next = [...sections];
                                next[idx] = { ...sec, title: e.target.value };
                                setSections(next);
                              }}
                            />
                          </div>
                        </div>
                        <div className="field" style={{ marginBottom: 10 }}>
                          <label>Subtitle</label>
                          <input
                            className="input"
                            value={sec.subtitle || ''}
                            onChange={(e) => {
                              const next = [...sections];
                              next[idx] = { ...sec, subtitle: e.target.value };
                              setSections(next);
                            }}
                          />
                        </div>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveSection(sections[idx])}>
                          <Save size={13} /> Save Section
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lens Types & Coatings Dynamic Pricing */}
              <div className="grid-2" style={{ gap: 20 }}>
                <div className="card-box">
                  <h2 className="h-card" style={{ marginBottom: 14 }}>Lens Types Pricing (CAD)</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {lensTypes.map((lt) => (
                      <div key={lt.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 4 }}>
                        <strong>{lt.name}</strong>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <input
                            type="number"
                            step="1"
                            className="input"
                            defaultValue={lt.starting_price_cad}
                            id={`lt-price-${lt.id}`}
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              const val = Number(document.getElementById(`lt-price-${lt.id}`).value);
                              await apiRequest(`/api/admin/lens-types/${lt.id}`, {
                                method: 'PUT',
                                body: { starting_price_cad: val },
                              });
                              notify(`Updated ${lt.name} price.`);
                              loadAllAdmin();
                            }}
                          >
                            Update
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card-box">
                  <h2 className="h-card" style={{ marginBottom: 14 }}>Lens Coatings &amp; Upgrades (CAD)</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {lensCoatings.map((co) => (
                      <div key={co.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 4 }}>
                        <strong>{co.name}</strong>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <input
                            type="number"
                            step="1"
                            className="input"
                            defaultValue={co.price_cad}
                            id={`co-price-${co.id}`}
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              const val = Number(document.getElementById(`co-price-${co.id}`).value);
                              await apiRequest(`/api/admin/lens-coatings/${co.id}`, {
                                method: 'PUT',
                                body: { price_cad: val },
                              });
                              notify(`Updated ${co.name} pricing.`);
                              loadAllAdmin();
                            }}
                          >
                            Update
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. INBOX & NEWSLETTER SUBSCRIBERS */}
          {tab === 'inbox' && (
            <div className="grid-2" style={{ gap: 24, alignItems: 'start' }}>
              <div className="card-box">
                <h2 className="h-card" style={{ marginBottom: 14 }}>Concierge Messages ({contactMessages.length})</h2>
                {contactMessages.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>No inquiries yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {contactMessages.map((m) => (
                      <div key={m.id} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <strong>{m.subject}</strong>
                          <select
                            className="select"
                            style={{ width: 'auto', minHeight: 32, fontSize: 12 }}
                            value={m.status}
                            onChange={async (e) => {
                              await apiRequest(`/api/admin/contact-messages/${m.id}`, {
                                method: 'PATCH',
                                body: { status: e.target.value },
                              });
                              notify('Message status updated.');
                              loadAllAdmin();
                            }}
                          >
                            <option value="new">New</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>
                        <div className="mono-spec">{m.full_name} • {m.email} {m.phone ? `• ${m.phone}` : ''}</div>
                        <p style={{ margin: '8px 0 0', fontSize: 13.5 }}>{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-box">
                <h2 className="h-card" style={{ marginBottom: 14 }}>Newsletter Subscribers ({subscribers.length})</h2>
                {subscribers.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>No subscribers yet.</p>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Email</th>
                          <th>Source</th>
                          <th>Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subscribers.map((s) => (
                          <tr key={s.id}>
                            <td><strong>{s.email}</strong></td>
                            <td><span className="badge">{s.source}</span></td>
                            <td className="mono-spec">{String(s.created_at).slice(0, 10)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. STORE SETTINGS */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="card-box" style={{ maxWidth: 820 }}>
              <span className="eyebrow">GLOBAL STORE CONFIGURATION</span>
              <h2 className="h-card" style={{ margin: '6px 0 18px' }}>
                Brand, WhatsApp Support, Shipping &amp; Payment Settings
              </h2>

              <div className="alert alert-info" style={{ fontSize: 13 }}>
                Enter the confirmed client WhatsApp number in international digits only (e.g. <code>14165550199</code>)
                to activate instant WhatsApp click-to-chat across all customer-facing pages.
              </div>

              {settingsList.map((row) => (
                <div className="field" key={row.setting_key}>
                  <label htmlFor={`set-${row.setting_key}`}>
                    {row.setting_key.replace(/_/g, ' ')} ({row.category})
                  </label>
                  <input
                    id={`set-${row.setting_key}`}
                    className="input"
                    value={settingsDraft[row.setting_key] ?? ''}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        [row.setting_key]: e.target.value,
                      }))
                    }
                  />
                  {row.description && (
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{row.description}</span>
                  )}
                </div>
              ))}

              <button type="submit" className="btn btn-primary">
                <Save size={15} /> Save All Store Settings
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
