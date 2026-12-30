import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Glasses,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { compressImageFileForUpload } from '../utils/faceLandmarkerPool';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import AdminAnalytics from '../components/AdminAnalytics';
import {
  CustomerDetailModal,
  LensRepDetailModal,
  MessageDetailModal,
  OrderDetailModal,
  PrescriptionDetailModal,
  ProductDetailModal,
} from '../components/AdminDetailModals';

const EMPTY_PRODUCT = {
  sku: '',
  product_code: '',
  model_no: '',
  name: '',
  category_id: 1,
  frame_shape_id: 1,
  product_type: 'eyeglasses',
  subtitle: '',
  description: '',
  material: 'Italian Bio-Acetate',
  price_cad: 139,
  price_tier: 'Standard',
  gender_group: 'men',
  badge: 'STANDARD',
  lens_width_mm: 52,
  bridge_width_mm: 18,
  temple_length_mm: 142,
  frame_width_mm: 138,
  fit_category: 'Medium',
  default_size: 'Medium',
  available_sizes: ['Small', 'Medium', 'Large'],
  is_featured: false,
  is_visible: true,
  is_placeholder: false,
  tryon_supported: true,
  tryon_style_key: 'rectangle',
  tryon_color_hex: '#191C1F',
  stock_quantity: 25,
  sold_count: 0,
  low_stock_threshold: 5,
  primary_image_url: '/assets/tryon/front-rectangle.jpg',
  variants: [
    { color_name: 'Matte Black', color_hex: '#1A1A1A', sku_suffix: 'BLK', is_default: true, is_visible: true },
    { color_name: 'Midnight Navy', color_hex: '#1E2E4A', sku_suffix: 'NVY', is_default: false, is_visible: true },
    { color_name: 'Havana Tortoise', color_hex: '#6E4224', sku_suffix: 'TOR', is_default: false, is_visible: true },
    { color_name: 'Slate Grey', color_hex: '#5B636E', sku_suffix: 'GRY', is_default: false, is_visible: true },
    { color_name: 'Forest Pine', color_hex: '#234A3C', sku_suffix: 'PIN', is_default: false, is_visible: true },
  ],
};

const ADMIN_SIZE_OPTIONS = [
  { key: 'Small', label: 'Small', range: 'Below 48 mm' },
  { key: 'Medium', label: 'Medium', range: '48 to 55 mm' },
  { key: 'Large', label: 'Large', range: 'Above 55 mm' },
  { key: 'XL', label: 'XL', range: 'Above 58 mm' },
];

const TRYON_SILHOUETTE_OPTIONS = [
  ['rectangle', 'Rectangle Optical'],
  ['square', 'Square Optical'],
  ['round', 'Round Wire Optical'],
  ['oval', 'Oval Optical'],
  ['cat-eye', 'Cat-Eye Optical'],
  ['geometric', 'Geometric Hexagonal'],
  ['browline', 'Clubmaster Browline'],
  ['aviator', 'Optical Aviator'],
  ['wayfarer', 'Bold Wayfarer'],
  ['rimless', 'Luxury Rimless'],
  ['kids', 'Kids Flexible Optical'],
  ['sun-square', 'Square Sunglasses'],
  ['sun-round', 'Round Sunglasses'],
  ['sun-cateye', 'Cat-Eye Sunglasses'],
];

const SECTION_IMAGE_FIELD = {
  hero: 'hero_image',
  virtual_tryon_promo: 'preview_image',
  lens_studio: 'image_url',
  lens_replacement_banner: 'image_url',
};

export default function AdminDashboardPage() {
  const { user, authLoading, login, logout, refreshSettings, notify } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');

  const handleAdminLogout = async () => {
    await logout();
    navigate('/');
  };

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');

  // Loaded Admin Data (all from live Turso DB)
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
  const [sections, setSections] = useState([]);
  const [settingsList, setSettingsList] = useState([]);
  const [settingsDraft, setSettingsDraft] = useState({});
  const [contactMessages, setContactMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);

  // Filters & Search
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('');
  const [prodVisFilter, setProdVisFilter] = useState('all');
  const [prodStockFilter, setProdStockFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  // Active Detail Modals & Selected Product Inline Controls
  const [selectedProdId, setSelectedProdId] = useState(null);
  const [optionsBusyId, setOptionsBusyId] = useState(null);
  const [detailProductId, setDetailProductId] = useState(null);
  const [detailOrderId, setDetailOrderId] = useState(null);
  const [detailRx, setDetailRx] = useState(null);
  const [detailLensRep, setDetailLensRep] = useState(null);
  const [detailCustomer, setDetailCustomer] = useState(null);
  const [detailMessage, setDetailMessage] = useState(null);

  // Create/Edit Forms
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [uploadingKey, setUploadingKey] = useState('');

  const [newCategoryForm, setNewCategoryForm] = useState({
    open: false,
    name: '',
    badge_text: 'NEW',
    starting_price_cad: 49,
    description: '',
    image_url: '/assets/images/collection-mens.jpg',
  });
  const [newShapeForm, setNewShapeForm] = useState({
    open: false,
    name: '',
    description: '',
    icon_key: 'rectangle',
  });
  const [newLensTypeForm, setNewLensTypeForm] = useState({
    open: false,
    name: '',
    short_description: '',
    starting_price_cad: 99,
    requires_prescription: true,
  });
  const [newCoatingForm, setNewCoatingForm] = useState({
    open: false,
    name: '',
    eyebrow: 'OPTICAL UPGRADE',
    description: '',
    price_cad: 45,
  });
  const [newSectionForm, setNewSectionForm] = useState({
    open: false,
    section_key: '',
    eyebrow: 'EDITORIAL',
    title: '',
    subtitle: '',
    image_url: '',
  });
  const [newSubscriberEmail, setNewSubscriberEmail] = useState('');
  const [newSettingForm, setNewSettingForm] = useState({ open: false, key: '', value: '' });

  // Live SMTP Configuration & Test State
  const [smtpForm, setSmtpForm] = useState({
    enabled: false,
    host: '',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    has_password: false,
    from_name: 'EYEFINITY Optical Atelier',
    from_email: '',
    admin_notify_email: '',
    configured: false,
  });
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpTestEmail, setSmtpTestEmail] = useState('');
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState(null);
  const [whatsappSaving, setWhatsappSaving] = useState(false);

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
        smtpRes,
        msgRes,
        subRes,
      ] = await Promise.all([
        apiRequest('/api/admin/dashboard'),
        apiRequest('/api/admin/products'),
        apiRequest('/api/admin/categories'),
        apiRequest('/api/admin/shapes'),
        apiRequest('/api/admin/lenses'),
        apiRequest('/api/admin/orders'),
        apiRequest('/api/admin/prescriptions'),
        apiRequest('/api/admin/lens-replacements'),
        apiRequest('/api/admin/customers'),
        apiRequest('/api/admin/homepage-sections'),
        apiRequest('/api/admin/settings'),
        apiRequest('/api/admin/smtp').catch(() => ({ smtp: null })),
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
      if (smtpRes?.smtp) {
        setSmtpForm((prev) => ({
          ...prev,
          ...smtpRes.smtp,
          pass: '',
        }));
      }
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

  // Derived active modal objects (stay fresh after edits/uploads!)
  const detailProduct = useMemo(
    () => products.find((p) => p.id === detailProductId) || null,
    [products, detailProductId]
  );
  const detailOrder = useMemo(
    () => orders.find((o) => o.id === detailOrderId) || null,
    [orders, detailOrderId]
  );

  // Live Inventory KPIs computed directly from loaded products (always 100% synced)
  const inventorySummary = useMemo(() => {
    let totalProducts = products.length;
    let inStockProducts = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    let totalRemaining = 0;
    let totalSold = 0;
    for (const p of products) {
      const rem = Math.max(0, Number(p.stock_quantity ?? 25));
      const sold = Math.max(0, Number(p.sold_count ?? 0));
      const thresh = Math.max(0, Number(p.low_stock_threshold ?? 5));
      totalRemaining += rem;
      totalSold += sold;
      if (rem <= 0) outOfStockProducts++;
      else if (rem <= thresh) lowStockProducts++;
      else inStockProducts++;
    }
    return {
      totalProducts,
      inStockProducts,
      lowStockProducts,
      outOfStockProducts,
      totalRemaining,
      totalSold,
      totalStocked: totalRemaining + totalSold,
    };
  }, [products]);

  // Filtered lists
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCatFilter && String(p.category_id) !== prodCatFilter) return false;
      if (prodVisFilter === 'visible' && !p.is_visible) return false;
      if (prodVisFilter === 'hidden' && p.is_visible) return false;
      if (prodStockFilter !== 'all' && p.stock_state !== prodStockFilter) return false;
      if (q) {
        const hay = `${p.id} ${p.product_code || ''} ${p.model_no || ''} ${p.name} ${p.sku} ${p.category_name} ${p.shape_name || ''} ${p.material || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, prodSearch, prodCatFilter, prodVisFilter, prodStockFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter && o.order_status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.first_name || ''} ${c.last_name || ''} ${c.email} ${c.phone || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [customers, customerSearch]);

  const uploadAdminImage = async (file, keyLabel = 'upload') => {
    if (!file) return null;
    setUploadingKey(keyLabel);
    try {
      const optimized = await compressImageFileForUpload(file, 1000, 0.88);
      const fd = new FormData();
      fd.append('image', optimized);
      const res = await apiRequest('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      notify('Image uploaded.');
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

  /* ==================== PRODUCT CRUD HANDLERS ==================== */
  const openCreateProduct = () => {
    setTab('products');
    setEditingProd('new');
    setProdForm({
      ...EMPTY_PRODUCT,
      sku: `EF-NEW-${Math.floor(100 + Math.random() * 900)}`,
      category_id: categories[0]?.id || 1,
      frame_shape_id: shapes[0]?.id || 1,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditProduct = (p) => {
    setTab('products');
    setEditingProd(p.id);
    setProdForm({
      sku: p.sku,
      product_code: p.product_code || '',
      model_no: p.model_no || p.sku || '',
      name: p.name,
      category_id: p.category_id,
      frame_shape_id: p.frame_shape_id || '',
      product_type: p.product_type,
      subtitle: p.subtitle || '',
      description: p.description || '',
      material: p.material || '',
      price_cad: Number(p.price_cad),
      price_tier: p.price_tier || 'Standard',
      gender_group: p.gender_group || 'men',
      badge: p.badge || '',
      lens_width_mm: p.lens_width_mm || '',
      bridge_width_mm: p.bridge_width_mm || '',
      temple_length_mm: p.temple_length_mm || '',
      frame_width_mm: p.frame_width_mm || '',
      fit_category: p.default_size || p.fit_category || 'Medium',
      default_size: p.default_size || p.fit_category || 'Medium',
      available_sizes:
        Array.isArray(p.available_sizes) && p.available_sizes.length > 0
          ? p.available_sizes
          : ['Small', 'Medium', 'Large'],
      is_featured: Boolean(p.is_featured),
      is_visible: Boolean(p.is_visible),
      is_placeholder: Boolean(p.is_placeholder),
      tryon_supported: Boolean(p.tryon_supported),
      tryon_style_key: p.tryon_style_key || 'rectangle',
      tryon_color_hex: p.tryon_color_hex || '#191C1F',
      stock_quantity: Number(p.stock_quantity ?? 25),
      sold_count: Number(p.sold_count ?? 0),
      low_stock_threshold: Number(p.low_stock_threshold ?? 5),
      primary_image_url: p.primary_image || '',
      variants: (p.variants || []).length
        ? p.variants.map((v) => ({
            id: v.id,
            color_name: v.color_name,
            color_hex: v.color_hex,
            sku_suffix: v.sku_suffix || '',
            is_default: Boolean(v.is_default),
            is_visible: v.is_visible === undefined ? true : Boolean(v.is_visible),
          }))
        : [
            { color_name: 'Matte Black', color_hex: '#1A1A1A', sku_suffix: 'BLK', is_default: true, is_visible: true },
          ],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      stock_quantity: Math.max(0, Number(prodForm.stock_quantity ?? 25)),
      sold_count: Math.max(0, Number(prodForm.sold_count ?? 0)),
      low_stock_threshold: Math.max(0, Number(prodForm.low_stock_threshold ?? 5)),
      variants: (prodForm.variants || []).filter((v) => v.color_name.trim()),
    };
    try {
      if (editingProd === 'new') {
        await apiRequest('/api/admin/products', { method: 'POST', body: payload });
        notify('Product created and published live.');
      } else {
        await apiRequest(`/api/admin/products/${editingProd}`, { method: 'PUT', body: payload });
        notify('Product updated live.');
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

  const handleToggleProductVisibility = async (p) => {
    try {
      const res = await apiRequest(`/api/admin/products/${p.id}/toggle-visibility`, {
        method: 'PATCH',
      });
      notify(`${p.name} is now ${res.is_visible ? 'visible' : 'hidden'} on the storefront.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAdjustProductStock = async (p, delta) => {
    try {
      const res = await apiRequest(`/api/admin/products/${p.id}/stock`, {
        method: 'PATCH',
        body: { add_stock: delta },
      });
      notify(`${p.name}: Remaining stock is now ${res.product?.stock_quantity ?? ''}.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleQuickPatchProductOptions = async (p, patchBody, successMsg) => {
    setOptionsBusyId(p.id);
    try {
      const res = await apiRequest(`/api/admin/products/${p.id}/options`, {
        method: 'PATCH',
        body: patchBody,
      });
      if (res?.product) {
        setProducts((prev) => prev.map((item) => (item.id === p.id ? res.product : item)));
      }
      if (successMsg) notify(successMsg);
    } catch (err) {
      notify(err.message);
    } finally {
      setOptionsBusyId(null);
    }
  };

  const handleUploadProductRowImage = async (productId, file) => {
    if (!file) return;
    try {
      const optimized = await compressImageFileForUpload(file, 1000, 0.88);
      const fd = new FormData();
      fd.append('image', optimized);
      fd.append('is_primary', 'true');
      await apiRequest(`/api/admin/products/${productId}/images`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      notify('Product primary image updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  /* ==================== ORDERS, RX, LENS REP, CUSTOMERS ==================== */
  const handleUpdateOrder = async (orderId, patch) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, { method: 'PATCH', body: patch });
      notify('Order updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteOrder = async (orderId, orderNumber) => {
    if (!window.confirm(`Delete order ${orderNumber} permanently?`)) return;
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
      notify(`Order ${orderNumber} deleted.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateRx = async (rxId, status, review_notes = '') => {
    try {
      await apiRequest(`/api/admin/prescriptions/${rxId}`, {
        method: 'PATCH',
        body: { status, review_notes },
      });
      notify('Prescription updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteRx = async (rxId) => {
    if (!window.confirm(`Delete prescription #${rxId}?`)) return;
    try {
      await apiRequest(`/api/admin/prescriptions/${rxId}`, { method: 'DELETE' });
      notify('Prescription deleted.');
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

  const handleDeleteLensRep = async (id, refNum) => {
    if (!window.confirm(`Delete lens replacement request ${refNum}?`)) return;
    try {
      await apiRequest(`/api/admin/lens-replacements/${id}`, { method: 'DELETE' });
      notify('Lens replacement request deleted.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleInspectCustomer = async (userId) => {
    try {
      const detail = await apiRequest(`/api/admin/customers/${userId}`);
      setDetailCustomer(detail);
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveCustomer = async (userId, payload) => {
    try {
      await apiRequest(`/api/admin/customers/${userId}`, { method: 'PUT', body: payload });
      notify('Customer profile updated.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCustomer = async (userId, email) => {
    if (!window.confirm(`Delete customer account "${email}" permanently?`)) return;
    try {
      await apiRequest(`/api/admin/customers/${userId}`, { method: 'DELETE' });
      notify('Customer deleted.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  /* ==================== CATEGORIES, SHAPES, LENSES, CMS, SETTINGS ==================== */
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: {
          name: newCategoryForm.name,
          badge_text: newCategoryForm.badge_text,
          starting_price_cad: Number(newCategoryForm.starting_price_cad || 39),
          description: newCategoryForm.description,
          image_url: newCategoryForm.image_url,
        },
      });
      notify('New collection created!');
      setNewCategoryForm({
        open: false,
        name: '',
        badge_text: 'NEW',
        starting_price_cad: 49,
        description: '',
        image_url: '/assets/images/collection-mens.jpg',
      });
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
          is_active: Boolean(cat.is_active),
        },
      });
      notify(`Collection "${cat.name}" saved.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete collection "${cat.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      notify(`Collection "${cat.name}" deleted.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleCreateShape = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/shapes', { method: 'POST', body: newShapeForm });
      notify('New frame shape added!');
      setNewShapeForm({ open: false, name: '', description: '', icon_key: 'rectangle' });
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveShape = async (sh) => {
    try {
      await apiRequest(`/api/admin/shapes/${sh.id}`, {
        method: 'PUT',
        body: { name: sh.name, description: sh.description, icon_key: sh.icon_key },
      });
      notify(`Shape "${sh.name}" updated.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteShape = async (sh) => {
    if (!window.confirm(`Delete shape "${sh.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/shapes/${sh.id}`, { method: 'DELETE' });
      notify(`Shape "${sh.name}" deleted.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleCreateLensType = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/lens-types', {
        method: 'POST',
        body: {
          ...newLensTypeForm,
          starting_price_cad: Number(newLensTypeForm.starting_price_cad || 0),
        },
      });
      notify('New lens type added!');
      setNewLensTypeForm({
        open: false,
        name: '',
        short_description: '',
        starting_price_cad: 99,
        requires_prescription: true,
      });
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteLensType = async (lt) => {
    if (!window.confirm(`Delete lens type "${lt.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/lens-types/${lt.id}`, { method: 'DELETE' });
      notify(`Lens type "${lt.name}" deleted.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleCreateCoating = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/lens-coatings', {
        method: 'POST',
        body: { ...newCoatingForm, price_cad: Number(newCoatingForm.price_cad || 0) },
      });
      notify('New lens coating added!');
      setNewCoatingForm({
        open: false,
        name: '',
        eyebrow: 'OPTICAL UPGRADE',
        description: '',
        price_cad: 45,
      });
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCoating = async (co) => {
    if (!window.confirm(`Delete lens coating "${co.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/lens-coatings/${co.id}`, { method: 'DELETE' });
      notify(`Coating "${co.name}" deleted.`);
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

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/homepage-sections', {
        method: 'POST',
        body: {
          section_key: newSectionForm.section_key || newSectionForm.title,
          eyebrow: newSectionForm.eyebrow,
          title: newSectionForm.title,
          subtitle: newSectionForm.subtitle,
          content: newSectionForm.image_url ? { image_url: newSectionForm.image_url } : {},
          is_visible: true,
        },
      });
      notify('New homepage section created.');
      setNewSectionForm({ open: false, section_key: '', eyebrow: 'EDITORIAL', title: '', subtitle: '', image_url: '' });
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteSection = async (sectionKey) => {
    if (!window.confirm(`Delete homepage section "${sectionKey}"?`)) return;
    try {
      await apiRequest(`/api/admin/homepage-sections/${sectionKey}`, { method: 'DELETE' });
      notify(`Section "${sectionKey}" deleted.`);
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteMessage = async (id) => {
    if (!window.confirm('Delete this concierge inquiry permanently?')) return;
    try {
      await apiRequest(`/api/admin/contact-messages/${id}`, { method: 'DELETE' });
      notify('Message deleted.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAddSubscriber = async (e) => {
    e.preventDefault();
    if (!newSubscriberEmail.trim()) return;
    try {
      await apiRequest('/api/admin/newsletter-subscribers', {
        method: 'POST',
        body: { email: newSubscriberEmail.trim(), source: 'admin' },
      });
      setNewSubscriberEmail('');
      notify('Subscriber added.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteSubscriber = async (id, email) => {
    if (!window.confirm(`Remove "${email}" from newsletter subscribers?`)) return;
    try {
      await apiRequest(`/api/admin/newsletter-subscribers/${id}`, { method: 'DELETE' });
      notify('Subscriber removed.');
      await loadAllAdmin();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveWhatsApp = async (e, clearNumber = false) => {
    e?.preventDefault();
    setWhatsappSaving(true);
    try {
      const cleanNum = clearNumber
        ? ''
        : String(settingsDraft.whatsapp_number || '').replace(/\D/g, '').slice(0, 20);
      const nextMsg =
        String(settingsDraft.whatsapp_default_message || '').trim() ||
        'Hello EYEFINITY, I would like assistance choosing frames or prescription lenses.';
      const nextLabel =
        String(settingsDraft.whatsapp_button_label || '').trim() || 'WhatsApp Concierge';

      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: {
          settings: {
            whatsapp_number: cleanNum,
            whatsapp_default_message: nextMsg,
            whatsapp_button_label: nextLabel,
          },
        },
      });
      setSettingsDraft((prev) => ({
        ...prev,
        whatsapp_number: cleanNum,
        whatsapp_default_message: nextMsg,
        whatsapp_button_label: nextLabel,
      }));
      await refreshSettings();
      await loadAllAdmin();
      notify(
        clearNumber
          ? 'WhatsApp number cleared.'
          : cleanNum
          ? `WhatsApp chat is now LIVE on +${cleanNum}!`
          : 'WhatsApp settings saved.'
      );
    } catch (err) {
      notify(err.message);
    } finally {
      setWhatsappSaving(false);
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
      notify('All store settings saved and published live.');
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAddCustomSetting = async (e) => {
    e.preventDefault();
    const k = newSettingForm.key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!k) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: { settings: { [k]: newSettingForm.value } },
      });
      setNewSettingForm({ open: false, key: '', value: '' });
      await loadAllAdmin();
      await refreshSettings();
      notify(`Setting "${k}" added.`);
    } catch (err) {
      notify(err.message);
    }
  };

  const applySmtpPreset = (preset) => {
    const presets = {
      gmail: { host: 'smtp.gmail.com', port: 587, secure: false },
      hostinger: { host: 'smtp.hostinger.com', port: 465, secure: true },
      outlook: { host: 'smtp.office365.com', port: 587, secure: false },
      zoho: { host: 'smtp.zoho.com', port: 465, secure: true },
      custom: { host: '', port: 587, secure: false },
    };
    const cfg = presets[preset] || presets.custom;
    setSmtpForm((prev) => ({ ...prev, ...cfg }));
    setSmtpTestResult(null);
  };

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSmtpSaving(true);
    setSmtpTestResult(null);
    try {
      const res = await apiRequest('/api/admin/smtp', {
        method: 'PUT',
        body: {
          enabled: Boolean(smtpForm.enabled),
          host: smtpForm.host,
          port: Number(smtpForm.port) || 587,
          secure: Boolean(smtpForm.secure),
          user: smtpForm.user,
          ...(smtpForm.pass ? { pass: smtpForm.pass } : {}),
          from_name: smtpForm.from_name,
          from_email: smtpForm.from_email,
          admin_notify_email: smtpForm.admin_notify_email,
        },
      });
      if (res?.smtp) {
        setSmtpForm((prev) => ({ ...prev, ...res.smtp, pass: '' }));
      }
      notify('SMTP email configuration saved live!');
    } catch (err) {
      notify(err.message);
    } finally {
      setSmtpSaving(false);
    }
  };

  const handleSendSmtpTest = async (e) => {
    e.preventDefault();
    if (!smtpTestEmail.trim()) return;
    setSmtpTesting(true);
    setSmtpTestResult(null);
    try {
      const res = await apiRequest('/api/admin/smtp/test', {
        method: 'POST',
        body: {
          test_email: smtpTestEmail.trim(),
          smtp: {
            host: smtpForm.host,
            port: Number(smtpForm.port) || 587,
            secure: Boolean(smtpForm.secure),
            user: smtpForm.user,
            ...(smtpForm.pass ? { pass: smtpForm.pass } : {}),
            from_name: smtpForm.from_name,
            from_email: smtpForm.from_email,
          },
        },
      });
      setSmtpTestResult({ ok: true, message: res.message || 'Test email sent!' });
      notify(res.message || 'SMTP test email sent!');
    } catch (err) {
      setSmtpTestResult({ ok: false, message: err.message });
      notify(err.message);
    } finally {
      setSmtpTesting(false);
    }
  };

  const navGroups = [
    {
      title: 'Operations',
      items: [
        { key: 'dashboard', label: 'Overview & Graphs', icon: LayoutDashboard },
        { key: 'orders', label: 'Orders', count: orders.length, icon: Package },
        { key: 'prescriptions', label: 'Prescriptions', count: prescriptions.length, icon: FileText },
        { key: 'lens_rep', label: 'Lens Replacements', count: lensReps.length, icon: RefreshCw },
        { key: 'customers', label: 'Customers', count: customers.length, icon: Users },
      ],
    },
    {
      title: 'Catalog & Pricing',
      items: [
        { key: 'products', label: 'Products & Media', count: products.length, icon: Glasses },
        { key: 'collections', label: 'Collections & Shapes', count: categories.length, icon: FolderKanban },
        { key: 'lenses', label: 'Lenses & Coatings', count: lensTypes.length + lensCoatings.length, icon: Layers },
      ],
    },
    {
      title: 'Website Control',
      items: [
        { key: 'cms', label: 'Homepage CMS', count: sections.length, icon: LayoutTemplate },
        { key: 'inbox', label: 'Inbox & Subscribers', count: contactMessages.length, icon: Mail },
        {
          key: 'whatsapp',
          label: 'WhatsApp Support',
          count: String(settingsDraft.whatsapp_number || '').replace(/\D/g, '') ? 'ON' : 'OFF',
          icon: MessageCircle,
        },
        { key: 'smtp', label: 'Email & SMTP', count: smtpForm.enabled && smtpForm.configured ? 'ON' : 'OFF', icon: Send },
        { key: 'settings', label: 'Store Settings', icon: Settings },
      ],
    },
  ];

  const activeTitle =
    navGroups.flatMap((g) => g.items).find((i) => i.key === tab)?.label || 'Admin Console';

  return (
    <>
      <SeoHead title="Admin Dashboard" description="EYEFINITY Complete E-Commerce Management Console" canonicalPath="/admin" />

      <div className="admin-shell">
        {/* DARK ATELIER SIDEBAR */}
        <aside className="admin-sidebar">
          <div style={{ padding: '4px 10px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.18em', color: '#5eead4', fontWeight: 700 }}>
              EYEFINITY ATELIER
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
              Control Center
            </div>
          </div>

          <div className="admin-sidebar-nav-list">
            {navGroups.map((group) => (
              <div key={group.title} style={{ marginBottom: 12 }}>
                <div className="admin-sidebar-group-title">{group.title}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`admin-nav-btn ${tab === item.key ? 'is-active' : ''}`}
                        onClick={() => setTab(item.key)}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                          <Icon size={15} />
                          <span>{item.label}</span>
                        </span>
                        {item.count !== undefined && (
                          <span className="admin-nav-count">{item.count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Pinned Sidebar Footer: Back to Home + Logout */}
          <div className="admin-sidebar-footer">
            <Link to="/" className="admin-sidebar-home-btn">
              <Home size={15} />
              <span>Back to Home</span>
            </Link>
            <button
              type="button"
              className="admin-sidebar-logout-btn"
              onClick={handleAdminLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* MAIN ADMIN WORKSPACE */}
        <main className="admin-main">
          {/* Sticky Action Topbar */}
          <div className="admin-topbar">
            <div>
              <span className="eyebrow">EYEFINITY STORE MANAGEMENT • LIVE CATALOG</span>
              <h1 className="h-card" style={{ margin: '2px 0 0', fontSize: '1.55rem' }}>
                {activeTitle}
              </h1>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" className="btn btn-accent btn-sm" onClick={openCreateProduct}>
                <Plus size={14} /> Add Product
              </button>
              <Link to="/" className="btn btn-outline btn-sm">
                <Home size={13} /> Back to Home
              </Link>
              <button type="button" className="btn btn-outline btn-sm" onClick={loadAllAdmin}>
                <RefreshCw size={13} /> Refresh
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: '#b42318', borderColor: '#fecdca' }}
                onClick={handleAdminLogout}
              >
                <LogOut size={13} /> Logout
              </button>
            </div>
          </div>

          {/* ================= 1. OVERVIEW & GRAPHS ================= */}
          {tab === 'dashboard' && dash && (
            <div className="admin-tab-panel" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {/* Live Inventory Verification Summary (Total Products, Total Stock, Sold, Remaining) */}
              <div className="grid-4" style={{ gap: 14 }}>
                <div className="card-box" style={{ padding: '16px 18px', borderTop: '3px solid var(--ink)' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                    Total Products
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--ink)', margin: '4px 0' }}>
                    {inventorySummary.totalProducts}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{inventorySummary.inStockProducts} In Stock</span>
                    {' • '}
                    <span style={{ color: '#b54708', fontWeight: 600 }}>{inventorySummary.lowStockProducts} Low</span>
                    {' • '}
                    <span style={{ color: '#b42318', fontWeight: 600 }}>{inventorySummary.outOfStockProducts} Out</span>
                  </div>
                </div>

                <div className="card-box" style={{ padding: '16px 18px', borderTop: '3px solid #334155' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                    Total Stocked Units
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
                    {inventorySummary.totalStocked.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    Total inventory (Sold + Remaining)
                  </div>
                </div>

                <div className="card-box" style={{ padding: '16px 18px', borderTop: '3px solid #0284c7' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                    Total Units Sold
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0369a1', margin: '4px 0' }}>
                    {inventorySummary.totalSold.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    Auto-tracked on every checkout
                  </div>
                </div>

                <div className="card-box" style={{ padding: '16px 18px', borderTop: '3px solid var(--accent)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                      Remaining Stock
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      style={{ background: 'none', border: 'none', padding: 0, fontSize: 11, fontWeight: 700, color: 'var(--accent)', textDecoration: 'underline', cursor: 'pointer' }}
                    >
                      Manage &rarr;
                    </button>
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)', margin: '4px 0' }}>
                    {inventorySummary.totalRemaining.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    Units available to sell right now
                  </div>
                </div>
              </div>

              <AdminAnalytics stats={dash.stats} analytics={dash.analytics} />

              <div className="grid-2" style={{ gap: 20 }}>
                <div className="card-box admin-chart-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h2 className="h-card" style={{ margin: 0 }}>Recent Orders</h2>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setTab('orders')}>
                      Manage All
                    </button>
                  </div>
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
                            <th>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dash.recentOrders.map((o) => (
                            <tr key={o.id}>
                              <td><strong>{o.order_number}</strong></td>
                              <td>{o.customer_name}</td>
                              <td><span className="badge badge-teal">{o.order_status.replace(/_/g, ' ')}</span></td>
                              <td><strong>{formatCAD(o.total_cad)}</strong></td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setDetailOrderId(o.id)}
                                >
                                  <Eye size={13} /> Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="card-box admin-chart-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h2 className="h-card" style={{ margin: 0 }}>Recent Concierge Inquiries</h2>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setTab('inbox')}>
                      Open Inbox
                    </button>
                  </div>
                  {dash.recentMessages.length === 0 ? (
                    <p style={{ color: 'var(--ink-muted)' }}>No contact inquiries yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {dash.recentMessages.map((m) => (
                        <div key={m.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 6, fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <strong>{m.subject}</strong>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <span className="badge">{m.status}</span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '4px 8px', fontSize: 11 }}
                                onClick={() => setDetailMessage(m)}
                              >
                                <Eye size={12} /> Details
                              </button>
                            </div>
                          </div>
                          <div style={{ color: 'var(--ink-muted)', fontSize: 12, marginTop: 2 }}>
                            {m.full_name} ({m.email})
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. PRODUCTS COMPLETE CRUD + IMAGE UPLOAD ================= */}
          {tab === 'products' && (
            <div>
              {editingProd !== null && (
                <form onSubmit={handleSaveProduct} className="card-box" style={{ marginBottom: 22, border: '2px solid var(--accent)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 className="h-card" style={{ margin: 0 }}>
                      {editingProd === 'new' ? 'Create New Product' : `Edit Product #${editingProd}`}
                    </h3>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingProd(null)}>
                      Close Form
                    </button>
                  </div>

                  {/* Product Primary Image Upload & Preview */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 18,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      padding: 16,
                      background: 'var(--bg-ivory)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      marginBottom: 18,
                    }}
                  >
                    <img
                      src={prodForm.primary_image_url || '/assets/tryon/front-rectangle.jpg'}
                      alt="Product preview"
                      style={{
                        width: 148,
                        height: 102,
                        objectFit: 'cover',
                        borderRadius: 6,
                        background: '#fff',
                        border: '1px solid var(--border)',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 230 }}>
                      <span className="eyebrow" style={{ marginBottom: 6, display: 'block' }}>
                        PRODUCT IMAGE (UPLOAD DIRECTLY TO CLOUD DB OR URL)
                      </span>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                        <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                          <Upload size={14} />{' '}
                          {uploadingKey === 'product_form' ? 'Uploading...' : 'Upload New Image'}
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
                        placeholder="Image URL (/assets/tryon/front-rectangle.jpg or uploaded URL)"
                        value={prodForm.primary_image_url}
                        onChange={(e) => setProdForm({ ...prodForm, primary_image_url: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid-3" style={{ gap: 12 }}>
                    <div className="field">
                      <label>Product ID (Catalog Code)</label>
                      <input
                        className="input"
                        placeholder="e.g. 127190"
                        value={prodForm.product_code}
                        onChange={(e) => setProdForm({ ...prodForm, product_code: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Model No.</label>
                      <input
                        className="input"
                        placeholder="e.g. JJ E11078"
                        value={prodForm.model_no}
                        onChange={(e) => setProdForm({ ...prodForm, model_no: e.target.value })}
                      />
                    </div>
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
                      <label>Collection / Category</label>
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
                        {TRYON_SILHOUETTE_OPTIONS.map(([val, lbl]) => (
                          <option key={val} value={val}>{lbl}</option>
                        ))}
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
                    <div className="field">
                      <label>Remaining Stock *</label>
                      <input type="number" min="0" className="input" required value={prodForm.stock_quantity} onChange={(e) => setProdForm({ ...prodForm, stock_quantity: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Units Sold</label>
                      <input type="number" min="0" className="input" value={prodForm.sold_count} onChange={(e) => setProdForm({ ...prodForm, sold_count: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Low-Stock Alert Threshold</label>
                      <input type="number" min="0" className="input" value={prodForm.low_stock_threshold} onChange={(e) => setProdForm({ ...prodForm, low_stock_threshold: e.target.value })} />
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

                  {/* Frame Size Radio Buttons + Show/Hide Sizes + Tier/Gender */}
                  <div style={{ padding: 14, background: '#f5f8f7', border: '1px solid #cce3de', borderRadius: 6, marginBottom: 16 }}>
                    <div className="grid-2" style={{ gap: 14, marginBottom: 12 }}>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Pricing Tier (Official CAD Category)</label>
                        <select
                          className="select"
                          value={prodForm.price_tier || 'Standard'}
                          onChange={(e) => setProdForm({ ...prodForm, price_tier: e.target.value })}
                        >
                          <option value="Standard">Standard (C$ 139)</option>
                          <option value="Premium">Premium (C$ 215)</option>
                          <option value="Luxury">Luxury (C$ 269–369)</option>
                          <option value="Kids">Kids (C$ 129)</option>
                        </select>
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Gender / Visibility Group</label>
                        <select
                          className="select"
                          value={prodForm.gender_group || 'men'}
                          onChange={(e) => setProdForm({ ...prodForm, gender_group: e.target.value })}
                        >
                          <option value="men">Men&apos;s Only</option>
                          <option value="women">Women&apos;s Only</option>
                          <option value="unisex">Men &amp; Women (Unisex — appears in both)</option>
                          <option value="kids">Kids&apos;</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <div className="eyebrow" style={{ marginBottom: 6 }}>
                        PRIMARY FRAME SIZE (PRODUCT FIT CATEGORY)
                      </div>
                      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                        {ADMIN_SIZE_OPTIONS.map((sz) => (
                          <label
                            key={sz.key}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 11px',
                              borderRadius: 6,
                              border: `1.5px solid ${prodForm.default_size === sz.key ? 'var(--accent)' : 'var(--border)'}`,
                              background: prodForm.default_size === sz.key ? '#ecfdf5' : '#fff',
                              fontSize: 12.5,
                              fontWeight: prodForm.default_size === sz.key ? 700 : 500,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name="edit_prod_default_size"
                              checked={prodForm.default_size === sz.key}
                              onChange={() =>
                                setProdForm({
                                  ...prodForm,
                                  default_size: sz.key,
                                  fit_category: sz.key,
                                  available_sizes: prodForm.available_sizes?.includes(sz.key)
                                    ? prodForm.available_sizes
                                    : [...(prodForm.available_sizes || []), sz.key],
                                })
                              }
                            />
                            <span>{sz.label}</span>
                            <span style={{ color: 'var(--ink-muted)', fontSize: 11 }}>({sz.range})</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="eyebrow" style={{ marginBottom: 6 }}>
                        SHOW / HIDE SIZE OPTIONS ON PRODUCT PAGE (SMALL / MEDIUM / LARGE / XL)
                      </div>
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        {ADMIN_SIZE_OPTIONS.map((sz) => {
                          const enabled = (prodForm.available_sizes || ['Small', 'Medium', 'Large']).includes(sz.key);
                          return (
                            <label
                              key={sz.key}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '5px 10px',
                                borderRadius: 999,
                                border: '1px solid var(--border)',
                                background: enabled ? '#fff' : '#f1f5f9',
                                opacity: enabled ? 1 : 0.65,
                                fontSize: 12.5,
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={(e) => {
                                  const curr = prodForm.available_sizes || ['Small', 'Medium', 'Large'];
                                  const next = e.target.checked
                                    ? [...new Set([...curr, sz.key])]
                                    : curr.filter((s) => s !== sz.key);
                                  if (next.length === 0) return;
                                  setProdForm({ ...prodForm, available_sizes: next });
                                }}
                              />
                              <span>{sz.label}</span>
                              <span style={{ fontSize: 10.5, color: enabled ? 'var(--accent)' : 'var(--ink-muted)' }}>
                                {enabled ? 'Shown' : 'Hidden'}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Color Swatches Manager (with Per-Color Show/Hide Toggle!) */}
                  <div style={{ padding: 14, background: 'var(--bg-ivory)', border: '1px solid var(--border)', borderRadius: 6, marginBottom: 16 }}>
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
                              { color_name: 'Deep Pine', color_hex: '#183C38', sku_suffix: 'NEW', is_default: false, is_visible: true },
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
                            placeholder="Color name (e.g. Matte Black)"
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
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={v.is_visible !== false}
                              onChange={(e) => {
                                const next = [...prodForm.variants];
                                next[idx] = { ...v, is_visible: e.target.checked };
                                setProdForm({ ...prodForm, variants: next });
                              }}
                            />
                            {v.is_visible !== false ? 'Visible' : 'Hidden'}
                          </label>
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

              {/* Live Inventory Verification Strip directly above Products Table */}
              <div className="grid-4" style={{ gap: 12, marginBottom: 14 }}>
                <div className="card-box" style={{ padding: '12px 15px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Total Products</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--ink)' }}>{inventorySummary.totalProducts}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {inventorySummary.inStockProducts} In Stock • {inventorySummary.lowStockProducts} Low • {inventorySummary.outOfStockProducts} Out
                  </div>
                </div>
                <div className="card-box" style={{ padding: '12px 15px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Total Stocked Units</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{inventorySummary.totalStocked.toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Sold + Remaining combined</div>
                </div>
                <div className="card-box" style={{ padding: '12px 15px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Total Sold</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1' }}>{inventorySummary.totalSold.toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Units sold across orders</div>
                </div>
                <div className="card-box" style={{ padding: '12px 15px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Remaining Stock</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent)' }}>{inventorySummary.totalRemaining.toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Available in inventory</div>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="admin-filter-bar">
                <div style={{ position: 'relative', flex: '1 1 200px' }}>
                  <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                  <input
                    className="input"
                    style={{ minHeight: 38, paddingLeft: 32, fontSize: 13 }}
                    placeholder="Search products by name, Product ID, Model No, SKU, shape..."
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: 38, fontSize: 13 }}
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                >
                  <option value="">All Collections ({products.length})</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} ({c.product_count || 0})
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: 38, fontSize: 13 }}
                  value={prodStockFilter}
                  onChange={(e) => setProdStockFilter(e.target.value)}
                >
                  <option value="all">All Stock Status</option>
                  <option value="in_stock">In Stock ({inventorySummary.inStockProducts})</option>
                  <option value="low_stock">Low Stock ({inventorySummary.lowStockProducts})</option>
                  <option value="out_of_stock">Out of Stock ({inventorySummary.outOfStockProducts})</option>
                </select>
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: 38, fontSize: 13 }}
                  value={prodVisFilter}
                  onChange={(e) => setProdVisFilter(e.target.value)}
                >
                  <option value="all">All Visibility</option>
                  <option value="visible">Visible Only</option>
                  <option value="hidden">Hidden Only</option>
                </select>
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProduct}>
                  <Plus size={14} /> New Product
                </button>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Product / SKU</th>
                      <th>Collection</th>
                      <th>Price</th>
                      <th>Inventory (Stock / Sold / Left)</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => {
                      const stockBg =
                        p.stock_state === 'out_of_stock'
                          ? '#fef3f2'
                          : p.stock_state === 'low_stock'
                          ? '#fffaeb'
                          : '#ecfdf5';
                      const stockCol =
                        p.stock_state === 'out_of_stock'
                          ? '#b42318'
                          : p.stock_state === 'low_stock'
                          ? '#b54708'
                          : '#0e4d45';
                      const isRowSelected = selectedProdId === p.id;
                      const prodSizes =
                        Array.isArray(p.available_sizes) && p.available_sizes.length > 0
                          ? p.available_sizes
                          : ['Small', 'Medium', 'Large'];
                      const prodDefaultSize = p.default_size || p.fit_category || 'Medium';
                      const visibleColorCount = (p.variants || []).filter((v) => v.is_visible !== 0).length;
                      return (
                      <React.Fragment key={p.id}>
                      <tr
                        onClick={() => setSelectedProdId(isRowSelected ? null : p.id)}
                        style={{
                          cursor: 'pointer',
                          background: isRowSelected ? '#f2faf8' : undefined,
                        }}
                      >
                        <td>
                          <img
                            src={p.primary_image}
                            alt={p.name}
                            style={{ width: 64, height: 48, objectFit: 'contain', borderRadius: 4, background: '#fff', border: '1px solid var(--border)' }}
                          />
                        </td>
                        <td>
                          <strong>{p.name}</strong>
                          <div className="mono-spec">
                            ID: <strong style={{ color: 'var(--accent)' }}>{p.product_code || p.id}</strong> • Model: {p.model_no || p.sku}
                          </div>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                            <span className="badge badge-teal" style={{ fontSize: 10, padding: '1px 7px' }}>
                              {p.price_tier || 'Standard'}
                            </span>
                            <span className="badge" style={{ fontSize: 10, padding: '1px 7px' }}>
                              Size: {prodDefaultSize} ({prodSizes.join('/')})
                            </span>
                            <span className="badge" style={{ fontSize: 10, padding: '1px 7px' }}>
                              {visibleColorCount}/{(p.variants || []).length} colors
                            </span>
                          </div>
                        </td>
                        <td>
                          {p.gender_group === 'unisex' ? "Men's & Women's (Unisex)" : p.category_name}
                          {p.shape_name ? ` • ${p.shape_name}` : ''}
                        </td>
                        <td><strong>{formatCAD(p.price_cad)}</strong></td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                className="badge"
                                style={{ background: stockBg, color: stockCol, fontSize: 10, padding: '2px 7px' }}
                              >
                                {p.stock_state === 'out_of_stock'
                                  ? 'OUT OF STOCK'
                                  : p.stock_state === 'low_stock'
                                  ? 'LOW STOCK'
                                  : 'IN STOCK'}
                              </span>
                              <span style={{ fontSize: 12, color: 'var(--ink-body)' }}>
                                Total: <strong>{p.total_stock}</strong> • Sold:{' '}
                                <strong style={{ color: '#0369a1' }}>{p.sold_count}</strong> • Left:{' '}
                                <strong style={{ color: stockCol }}>{p.remaining_stock}</strong>
                              </span>
                            </div>
                            <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '2px 7px', minHeight: 24, fontSize: 11 }}
                                onClick={() => handleAdjustProductStock(p, -1)}
                                disabled={p.remaining_stock <= 0}
                                title="Reduce remaining stock by 1"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '2px 7px', minHeight: 24, fontSize: 11 }}
                                onClick={() => handleAdjustProductStock(p, 1)}
                                title="Add 1 to remaining stock"
                              >
                                +1
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '2px 7px', minHeight: 24, fontSize: 11, color: 'var(--accent)', borderColor: 'var(--accent)' }}
                                onClick={() => handleAdjustProductStock(p, 10)}
                                title="Quick restock +10 units"
                              >
                                +10 Restock
                              </button>
                            </div>
                          </div>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleToggleProductVisibility(p)}
                            className={p.is_visible ? 'badge badge-teal' : 'badge'}
                            style={{ border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            title="Click to toggle visibility"
                          >
                            {p.is_visible ? <Eye size={11} /> : <EyeOff size={11} />}
                            {p.is_visible ? 'Visible' : 'Hidden'}
                          </button>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="admin-action-group">
                            <button
                              type="button"
                              className={`btn btn-sm ${isRowSelected ? 'btn-accent' : 'btn-outline'}`}
                              style={{ padding: '5px 9px', fontSize: 11.5 }}
                              onClick={() => setSelectedProdId(isRowSelected ? null : p.id)}
                              title="Configure Small/Medium/Large/XL sizes and color visibility"
                            >
                              Sizes &amp; Colors
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: '5px 9px', fontSize: 11.5 }}
                              onClick={() => setDetailProductId(p.id)}
                            >
                              <Eye size={13} /> Details
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => openEditProduct(p)}
                              title="Edit Product"
                            >
                              <Edit3 size={14} />
                            </button>
                            <label className="icon-btn" title="Upload New Primary Photo" style={{ cursor: 'pointer' }}>
                              <Upload size={14} />
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                style={{ display: 'none' }}
                                onChange={(e) => handleUploadProductRowImage(p.id, e.target.files?.[0])}
                              />
                            </label>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              title="Delete Product"
                            >
                              <Trash2 size={14} color="var(--danger)" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* INLINE EXPANDED SIZE RADIO BUTTONS + SHOW/HIDE SIZES (S/M/L/XL) + SHOW/HIDE COLORS */}
                      {isRowSelected && (
                        <tr style={{ background: '#f8fbfa' }}>
                          <td colSpan={7} style={{ padding: '16px 18px', borderBottom: '2px solid var(--accent)' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                              {/* Detailed Category + Primary Size Header */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                                <div>
                                  <span className="eyebrow" style={{ color: 'var(--accent)' }}>
                                    SELECTED PRODUCT CONTROLS • ID {p.product_code || p.id}
                                  </span>
                                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                                    {p.name} —{' '}
                                    <span style={{ color: 'var(--accent)' }}>
                                      {p.price_tier || 'Standard'} Tier ({formatCAD(p.price_cad)})
                                    </span>{' '}
                                    • Category:{' '}
                                    <strong>
                                      {p.gender_group === 'unisex' ? "Men's & Women's" : p.category_name}
                                    </strong>{' '}
                                    • Fit Category: <strong>{prodDefaultSize}</strong>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setSelectedProdId(null)}
                                >
                                  Collapse
                                </button>
                              </div>

                              {/* 1. Primary Frame Size Radio Buttons (Small / Medium / Large) */}
                              <div
                                style={{
                                  padding: 12,
                                  background: '#ffffff',
                                  border: '1px solid var(--border)',
                                  borderRadius: 8,
                                }}
                              >
                                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8 }}>
                                  1. Product Fit Size Category (Select Primary Size Radio)
                                </div>
                                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                  {['Small', 'Medium', 'Large'].map((szKey) => {
                                    const spec = ADMIN_SIZE_OPTIONS.find((s) => s.key === szKey);
                                    const checked = prodDefaultSize === szKey;
                                    return (
                                      <label
                                        key={szKey}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 8,
                                          padding: '8px 14px',
                                          borderRadius: 8,
                                          border: `1.5px solid ${checked ? 'var(--accent)' : 'var(--border)'}`,
                                          background: checked ? '#ecfdf5' : '#fff',
                                          cursor: optionsBusyId === p.id ? 'wait' : 'pointer',
                                          fontSize: 13,
                                        }}
                                      >
                                        <input
                                          type="radio"
                                          name={`row_primary_size_${p.id}`}
                                          checked={checked}
                                          disabled={optionsBusyId === p.id}
                                          onChange={() => {
                                            const nextAvail = prodSizes.includes(szKey)
                                              ? prodSizes
                                              : [...prodSizes, szKey];
                                            handleQuickPatchProductOptions(
                                              p,
                                              { default_size: szKey, available_sizes: nextAvail },
                                              `${p.name}: Primary size set to ${szKey} (${spec?.range}).`
                                            );
                                          }}
                                        />
                                        <strong>{szKey}</strong>
                                        <span style={{ color: 'var(--ink-muted)', fontSize: 11.5 }}>
                                          ({spec?.range})
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* 2. Show / Hide Size Options (Small, Medium, Large, XL) */}
                              <div
                                style={{
                                  padding: 12,
                                  background: '#ffffff',
                                  border: '1px solid var(--border)',
                                  borderRadius: 8,
                                }}
                              >
                                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8 }}>
                                  2. Show / Hide Frame Sizes on Storefront (Small, Medium, Large, XL)
                                </div>
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                  {ADMIN_SIZE_OPTIONS.map((sz) => {
                                    const isShown = prodSizes.includes(sz.key);
                                    return (
                                      <button
                                        key={sz.key}
                                        type="button"
                                        disabled={optionsBusyId === p.id || (isShown && prodSizes.length <= 1)}
                                        onClick={() => {
                                          const nextSizes = isShown
                                            ? prodSizes.filter((s) => s !== sz.key)
                                            : [...prodSizes, sz.key];
                                          const nextDefault = nextSizes.includes(prodDefaultSize)
                                            ? prodDefaultSize
                                            : nextSizes[0];
                                          handleQuickPatchProductOptions(
                                            p,
                                            { default_size: nextDefault, available_sizes: nextSizes },
                                            `${p.name}: Size "${sz.label}" is now ${isShown ? 'hidden' : 'shown'} on storefront.`
                                          );
                                        }}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 7,
                                          padding: '7px 12px',
                                          borderRadius: 999,
                                          border: `1.5px solid ${isShown ? 'var(--accent)' : '#cbd5e1'}`,
                                          background: isShown ? '#eff8f6' : '#f1f5f9',
                                          color: isShown ? '#0e4d45' : '#64748b',
                                          fontSize: 12.5,
                                          fontWeight: 600,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        {isShown ? <Eye size={13} /> : <EyeOff size={13} />}
                                        <span>{sz.label}</span>
                                        <span style={{ fontSize: 11, opacity: 0.8 }}>({sz.range})</span>
                                        <span
                                          style={{
                                            fontSize: 10,
                                            textTransform: 'uppercase',
                                            padding: '1px 6px',
                                            borderRadius: 999,
                                            background: isShown ? 'var(--accent)' : '#94a3b8',
                                            color: '#fff',
                                          }}
                                        >
                                          {isShown ? 'Shown' : 'Hidden'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* 3. Show / Hide Specific Color Swatches */}
                              <div
                                style={{
                                  padding: 12,
                                  background: '#ffffff',
                                  border: '1px solid var(--border)',
                                  borderRadius: 8,
                                }}
                              >
                                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8 }}>
                                  3. Show / Hide Color Options on Storefront ({visibleColorCount} of {(p.variants || []).length} visible)
                                </div>
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                  {(p.variants || []).map((v) => {
                                    const colorShown = v.is_visible !== 0;
                                    return (
                                      <button
                                        key={v.id}
                                        type="button"
                                        disabled={optionsBusyId === p.id || (colorShown && visibleColorCount <= 1)}
                                        onClick={() =>
                                          handleQuickPatchProductOptions(
                                            p,
                                            { variant_visibility: [{ id: v.id, is_visible: !colorShown }] },
                                            `${p.name}: Color "${v.color_name}" is now ${colorShown ? 'hidden' : 'shown'}.`
                                          )
                                        }
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 7,
                                          padding: '7px 12px',
                                          borderRadius: 999,
                                          border: `1.5px solid ${colorShown ? 'var(--accent)' : '#cbd5e1'}`,
                                          background: colorShown ? '#ffffff' : '#f1f5f9',
                                          color: colorShown ? 'var(--ink)' : '#64748b',
                                          fontSize: 12.5,
                                          fontWeight: 600,
                                          opacity: colorShown ? 1 : 0.72,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        <span
                                          style={{
                                            width: 14,
                                            height: 14,
                                            borderRadius: '50%',
                                            background: v.color_hex,
                                            border: '1px solid rgba(0,0,0,0.22)',
                                          }}
                                        />
                                        <span>{v.color_name}</span>
                                        <span
                                          style={{
                                            fontSize: 10,
                                            textTransform: 'uppercase',
                                            padding: '1px 6px',
                                            borderRadius: 999,
                                            background: colorShown ? 'var(--accent)' : '#94a3b8',
                                            color: '#fff',
                                          }}
                                        >
                                          {colorShown ? 'Shown' : 'Hidden'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                      </React.Fragment>
                    );})}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 3. COLLECTIONS & FRAME SHAPES FULL CRUD ================= */}
          {tab === 'collections' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Collections CRUD */}
              <div className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div>
                    <span className="eyebrow">NAVBAR &amp; HOMEPAGE COLLECTIONS</span>
                    <h2 className="h-card" style={{ margin: '2px 0 0' }}>Collections ({categories.length})</h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setNewCategoryForm((p) => ({ ...p, open: !p.open }))}
                  >
                    <Plus size={14} /> Add Collection
                  </button>
                </div>

                {newCategoryForm.open && (
                  <form onSubmit={handleCreateCategory} style={{ padding: 16, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 8, marginBottom: 18 }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Create New Collection</h3>
                    <div className="grid-3" style={{ gap: 10 }}>
                      <div className="field">
                        <label>Collection Name *</label>
                        <input className="input" required value={newCategoryForm.name} onChange={(e) => setNewCategoryForm({ ...newCategoryForm, name: e.target.value })} placeholder="e.g. Titanium Series" />
                      </div>
                      <div className="field">
                        <label>Badge</label>
                        <input className="input" value={newCategoryForm.badge_text} onChange={(e) => setNewCategoryForm({ ...newCategoryForm, badge_text: e.target.value })} />
                      </div>
                      <div className="field">
                        <label>Starting Price (CAD)</label>
                        <input type="number" className="input" value={newCategoryForm.starting_price_cad} onChange={(e) => setNewCategoryForm({ ...newCategoryForm, starting_price_cad: e.target.value })} />
                      </div>
                    </div>
                    <div className="field">
                      <label>Description</label>
                      <input className="input" value={newCategoryForm.description} onChange={(e) => setNewCategoryForm({ ...newCategoryForm, description: e.target.value })} />
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
                      <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={13} /> {uploadingKey === 'new_cat' ? 'Uploading...' : 'Upload Cover Image'}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const url = await uploadAdminImage(e.target.files?.[0], 'new_cat');
                            if (url) setNewCategoryForm((p) => ({ ...p, image_url: url }));
                          }}
                        />
                      </label>
                      <span className="mono-spec">{newCategoryForm.image_url}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Create Collection</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setNewCategoryForm((p) => ({ ...p, open: false }))}>Cancel</button>
                    </div>
                  </form>
                )}

                <div className="grid-2" style={{ gap: 16 }}>
                  {categories.map((cat, idx) => (
                    <div key={cat.id} style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-ivory)' }}>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
                        <img
                          src={cat.image_url || '/assets/images/collection-optical.jpg'}
                          alt={cat.name}
                          style={{ width: 84, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                        />
                        <div style={{ flex: 1 }}>
                          <strong>{cat.name}</strong>
                          <div className="mono-spec">{cat.slug} • {cat.product_count || 0} products</div>
                          <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', padding: '4px 9px', fontSize: 11.5 }}>
                              <ImageIcon size={12} /> {uploadingKey === `cat_${cat.id}` ? 'Uploading...' : 'Upload Image'}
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
                            <label style={{ fontSize: 12 }}>
                              <input
                                type="checkbox"
                                checked={Boolean(cat.is_active)}
                                onChange={(e) => {
                                  const next = [...categories];
                                  next[idx] = { ...cat, is_active: e.target.checked };
                                  setCategories(next);
                                }}
                              /> Active
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="grid-2" style={{ gap: 8 }}>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Name</label>
                          <input className="input" value={cat.name} onChange={(e) => { const n = [...categories]; n[idx] = { ...cat, name: e.target.value }; setCategories(n); }} />
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Badge / Starting CAD</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input className="input" value={cat.badge_text || ''} onChange={(e) => { const n = [...categories]; n[idx] = { ...cat, badge_text: e.target.value }; setCategories(n); }} />
                            <input type="number" className="input" style={{ width: 82 }} value={cat.starting_price_cad || 0} onChange={(e) => { const n = [...categories]; n[idx] = { ...cat, starting_price_cad: e.target.value }; setCategories(n); }} />
                          </div>
                        </div>
                      </div>
                      <div className="field" style={{ marginBottom: 10 }}>
                        <label>Description</label>
                        <input className="input" value={cat.description || ''} onChange={(e) => { const n = [...categories]; n[idx] = { ...cat, description: e.target.value }; setCategories(n); }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveCategory(categories[idx])}>
                          <Save size={13} /> Save
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteCategory(cat)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Frame Shapes CRUD */}
              <div className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div>
                    <span className="eyebrow">CATALOGUE SHAPE FILTERS</span>
                    <h2 className="h-card" style={{ margin: '2px 0 0' }}>Frame Shapes ({shapes.length})</h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setNewShapeForm((p) => ({ ...p, open: !p.open }))}
                  >
                    <Plus size={14} /> Add Shape
                  </button>
                </div>

                {newShapeForm.open && (
                  <form onSubmit={handleCreateShape} style={{ padding: 14, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 8, marginBottom: 16 }}>
                    <div className="grid-3" style={{ gap: 10 }}>
                      <div className="field">
                        <label>Shape Name *</label>
                        <input className="input" required value={newShapeForm.name} onChange={(e) => setNewShapeForm({ ...newShapeForm, name: e.target.value })} placeholder="e.g. Rimless" />
                      </div>
                      <div className="field">
                        <label>Icon Key</label>
                        <input className="input" value={newShapeForm.icon_key} onChange={(e) => setNewShapeForm({ ...newShapeForm, icon_key: e.target.value })} />
                      </div>
                      <div className="field">
                        <label>Description</label>
                        <input className="input" value={newShapeForm.description} onChange={(e) => setNewShapeForm({ ...newShapeForm, description: e.target.value })} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Create Shape</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setNewShapeForm((p) => ({ ...p, open: false }))}>Cancel</button>
                    </div>
                  </form>
                )}

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Products</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shapes.map((sh, idx) => (
                        <tr key={sh.id}>
                          <td>
                            <input
                              className="input"
                              style={{ minHeight: 34, fontSize: 13 }}
                              value={sh.name}
                              onChange={(e) => { const n = [...shapes]; n[idx] = { ...sh, name: e.target.value }; setShapes(n); }}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              style={{ minHeight: 34, fontSize: 13 }}
                              value={sh.description || ''}
                              onChange={(e) => { const n = [...shapes]; n[idx] = { ...sh, description: e.target.value }; setShapes(n); }}
                            />
                          </td>
                          <td className="mono-spec">{sh.product_count || 0}</td>
                          <td>
                            <div className="admin-action-group">
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSaveShape(shapes[idx])}>
                                <Save size={13} /> Save
                              </button>
                              <button type="button" className="icon-btn" onClick={() => handleDeleteShape(sh)} title="Delete Shape">
                                <Trash2 size={14} color="var(--danger)" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 4. LENS TYPES & COATINGS FULL CRUD ================= */}
          {tab === 'lenses' && (
            <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
              {/* Lens Types */}
              <div className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h2 className="h-card" style={{ margin: 0 }}>Lens Types ({lensTypes.length})</h2>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setNewLensTypeForm((p) => ({ ...p, open: !p.open }))}>
                    <Plus size={13} /> Add Lens Type
                  </button>
                </div>

                {newLensTypeForm.open && (
                  <form onSubmit={handleCreateLensType} style={{ padding: 12, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 6, marginBottom: 14 }}>
                    <div className="field"><label>Name *</label><input className="input" required value={newLensTypeForm.name} onChange={(e) => setNewLensTypeForm({ ...newLensTypeForm, name: e.target.value })} /></div>
                    <div className="field"><label>Price (CAD) *</label><input type="number" className="input" required value={newLensTypeForm.starting_price_cad} onChange={(e) => setNewLensTypeForm({ ...newLensTypeForm, starting_price_cad: e.target.value })} /></div>
                    <div className="field"><label>Short Description</label><input className="input" value={newLensTypeForm.short_description} onChange={(e) => setNewLensTypeForm({ ...newLensTypeForm, short_description: e.target.value })} /></div>
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Create Lens Type</button>
                  </form>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {lensTypes.map((lt, idx) => (
                    <div key={lt.id} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--bg-ivory)' }}>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <input className="input" style={{ flex: 1, minHeight: 36 }} value={lt.name} onChange={(e) => { const n = [...lensTypes]; n[idx] = { ...lt, name: e.target.value }; setLensTypes(n); }} />
                        <input type="number" step="1" className="input" style={{ width: 92, minHeight: 36 }} value={lt.starting_price_cad} onChange={(e) => { const n = [...lensTypes]; n[idx] = { ...lt, starting_price_cad: e.target.value }; setLensTypes(n); }} />
                      </div>
                      <input className="input" style={{ minHeight: 34, fontSize: 12.5, marginBottom: 10 }} value={lt.short_description || ''} onChange={(e) => { const n = [...lensTypes]; n[idx] = { ...lt, short_description: e.target.value }; setLensTypes(n); }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label style={{ fontSize: 12 }}>
                          <input type="checkbox" checked={Boolean(lt.is_active)} onChange={(e) => { const n = [...lensTypes]; n[idx] = { ...lt, is_active: e.target.checked }; setLensTypes(n); }} /> Active
                        </label>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={async () => {
                              await apiRequest(`/api/admin/lens-types/${lt.id}`, {
                                method: 'PUT',
                                body: {
                                  name: lensTypes[idx].name,
                                  short_description: lensTypes[idx].short_description,
                                  starting_price_cad: Number(lensTypes[idx].starting_price_cad),
                                  is_active: Boolean(lensTypes[idx].is_active),
                                },
                              });
                              notify(`Updated ${lensTypes[idx].name}.`);
                              loadAllAdmin();
                            }}
                          >
                            <Save size={12} /> Save
                          </button>
                          <button type="button" className="icon-btn" onClick={() => handleDeleteLensType(lt)} title="Delete">
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lens Coatings */}
              <div className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h2 className="h-card" style={{ margin: 0 }}>Lens Coatings ({lensCoatings.length})</h2>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setNewCoatingForm((p) => ({ ...p, open: !p.open }))}>
                    <Plus size={13} /> Add Coating
                  </button>
                </div>

                {newCoatingForm.open && (
                  <form onSubmit={handleCreateCoating} style={{ padding: 12, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 6, marginBottom: 14 }}>
                    <div className="field"><label>Name *</label><input className="input" required value={newCoatingForm.name} onChange={(e) => setNewCoatingForm({ ...newCoatingForm, name: e.target.value })} /></div>
                    <div className="field"><label>Price (CAD, 0 = Free)</label><input type="number" className="input" required value={newCoatingForm.price_cad} onChange={(e) => setNewCoatingForm({ ...newCoatingForm, price_cad: e.target.value })} /></div>
                    <div className="field"><label>Description</label><input className="input" value={newCoatingForm.description} onChange={(e) => setNewCoatingForm({ ...newCoatingForm, description: e.target.value })} /></div>
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Create Coating</button>
                  </form>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {lensCoatings.map((co, idx) => (
                    <div key={co.id} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--bg-ivory)' }}>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <input className="input" style={{ flex: 1, minHeight: 36 }} value={co.name} onChange={(e) => { const n = [...lensCoatings]; n[idx] = { ...co, name: e.target.value }; setLensCoatings(n); }} />
                        <input type="number" step="1" className="input" style={{ width: 92, minHeight: 36 }} value={co.price_cad} onChange={(e) => { const n = [...lensCoatings]; n[idx] = { ...co, price_cad: e.target.value }; setLensCoatings(n); }} />
                      </div>
                      <input className="input" style={{ minHeight: 34, fontSize: 12.5, marginBottom: 10 }} value={co.description || ''} onChange={(e) => { const n = [...lensCoatings]; n[idx] = { ...co, description: e.target.value }; setLensCoatings(n); }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label style={{ fontSize: 12 }}>
                          <input type="checkbox" checked={Boolean(co.is_active)} onChange={(e) => { const n = [...lensCoatings]; n[idx] = { ...co, is_active: e.target.checked }; setLensCoatings(n); }} /> Active
                        </label>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={async () => {
                              await apiRequest(`/api/admin/lens-coatings/${co.id}`, {
                                method: 'PUT',
                                body: {
                                  name: lensCoatings[idx].name,
                                  description: lensCoatings[idx].description,
                                  price_cad: Number(lensCoatings[idx].price_cad),
                                  is_active: Boolean(lensCoatings[idx].is_active),
                                },
                              });
                              notify(`Updated ${lensCoatings[idx].name}.`);
                              loadAllAdmin();
                            }}
                          >
                            <Save size={12} /> Save
                          </button>
                          <button type="button" className="icon-btn" onClick={() => handleDeleteCoating(co)} title="Delete">
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= 5. ORDERS MANAGEMENT WITH DETAILS & DELETE ================= */}
          {tab === 'orders' && (
            <div>
              <div className="admin-filter-bar">
                <div style={{ position: 'relative', flex: '1 1 220px' }}>
                  <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                  <input
                    className="input"
                    style={{ minHeight: 38, paddingLeft: 32, fontSize: 13 }}
                    placeholder="Search orders by number, customer, email..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: 38, fontSize: 13 }}
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses ({orders.length})</option>
                  {['received_pending_payment', 'awaiting_prescription', 'in_optical_lab', 'quality_inspection', 'shipped', 'delivered', 'cancelled'].map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="card-box">No orders matched your filter.</div>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Payment</th>
                        <th>Fulfillment</th>
                        <th>Total</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <strong>{o.order_number}</strong>
                            <div className="mono-spec">{String(o.created_at).slice(0, 10)}</div>
                          </td>
                          <td>
                            <strong>{o.customer_name}</strong>
                            <div className="mono-spec">{o.customer_email}</div>
                          </td>
                          <td>
                            <div><strong>{(o.items || []).length} item(s)</strong></div>
                            {(o.items || []).slice(0, 2).map((it) => (
                              <div key={it.id} className="mono-spec" style={{ fontSize: 11, marginTop: 2 }}>
                                {it.title}
                                {it.configuration?.frameSize ? (
                                  <strong style={{ color: 'var(--accent)' }}> • Size: {it.configuration.frameSize}</strong>
                                ) : null}
                                {it.variant_name ? ` • ${it.variant_name}` : ''}
                              </div>
                            ))}
                          </td>
                          <td>
                            <select
                              className="select"
                              style={{ width: 'auto', minHeight: 32, fontSize: 11.5 }}
                              value={o.payment_status}
                              onChange={(e) => handleUpdateOrder(o.id, { payment_status: e.target.value })}
                            >
                              {['unpaid', 'pending_gateway_configuration', 'authorized', 'paid', 'refunded'].map((ps) => (
                                <option key={ps} value={ps}>{ps.replace(/_/g, ' ')}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className="select"
                              style={{ width: 'auto', minHeight: 32, fontSize: 11.5 }}
                              value={o.order_status}
                              onChange={(e) => handleUpdateOrder(o.id, { order_status: e.target.value })}
                            >
                              {['received_pending_payment', 'awaiting_prescription', 'in_optical_lab', 'quality_inspection', 'shipped', 'delivered', 'cancelled'].map((st) => (
                                <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                              ))}
                            </select>
                          </td>
                          <td><strong>{formatCAD(o.total_cad)}</strong></td>
                          <td>
                            <div className="admin-action-group">
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailOrderId(o.id)}>
                                <Eye size={13} /> Details
                              </button>
                              <button type="button" className="icon-btn" onClick={() => handleDeleteOrder(o.id, o.order_number)} title="Delete Order">
                                <Trash2 size={14} color="var(--danger)" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= 6. PRESCRIPTIONS REVIEW QUEUE ================= */}
          {tab === 'prescriptions' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Patient / Method</th>
                    <th>Optical Values / File</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((rx) => (
                    <tr key={rx.id}>
                      <td><strong>#{rx.id}</strong></td>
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
                          style={{ width: 'auto', minHeight: 32, fontSize: 12 }}
                          value={rx.status}
                          onChange={(e) => handleUpdateRx(rx.id, e.target.value, rx.review_notes || '')}
                        >
                          {['pending_upload', 'pending_review', 'verified', 'clarification_needed', 'rejected'].map((st) => (
                            <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailRx(rx)}>
                            <Eye size={13} /> Details
                          </button>
                          {rx.has_file && (
                            <a href={`/api/prescriptions/${rx.id}/file`} target="_blank" rel="noreferrer" className="icon-btn" title="Download Private Rx">
                              <Download size={14} />
                            </a>
                          )}
                          <button type="button" className="icon-btn" onClick={() => handleDeleteRx(rx.id)} title="Delete Prescription">
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= 7. LENS REPLACEMENTS ================= */}
          {tab === 'lens_rep' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Customer</th>
                    <th>Existing Frame</th>
                    <th>Compatibility</th>
                    <th>Workflow</th>
                    <th>Actions</th>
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
                        <div className="mono-spec">{lr.lens_type_name} • Est. {formatCAD(lr.estimated_total_cad)}</div>
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 32, fontSize: 11.5 }}
                          value={lr.compatibility_status}
                          onChange={(e) => handleUpdateLensRep(lr.id, { compatibility_status: e.target.value })}
                        >
                          <option value="pending_lab_inspection">Pending Inspection</option>
                          <option value="compatible">Compatible</option>
                          <option value="requires_optician_call">Optician Call</option>
                          <option value="incompatible">Incompatible</option>
                        </select>
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', minHeight: 32, fontSize: 11.5 }}
                          value={lr.status}
                          onChange={(e) => handleUpdateLensRep(lr.id, { status: e.target.value })}
                        >
                          {['submitted', 'awaiting_frame', 'lab_inspection', 'in_production', 'completed', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailLensRep(lr)}>
                            <Eye size={13} /> Details
                          </button>
                          <button type="button" className="icon-btn" onClick={() => handleDeleteLensRep(lr.id, lr.request_number)} title="Delete Request">
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= 8. CUSTOMERS FULL CRUD ================= */}
          {tab === 'customers' && (
            <div>
              <div className="admin-filter-bar">
                <div style={{ position: 'relative', flex: '1 1 240px' }}>
                  <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                  <input
                    className="input"
                    style={{ minHeight: 38, paddingLeft: 32, fontSize: 13 }}
                    placeholder="Search customers by name, email, phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Phone / PD</th>
                      <th>Orders</th>
                      <th>Lifetime (CAD)</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((c) => (
                      <tr key={c.user_id}>
                        <td>
                          <strong>{c.first_name} {c.last_name}</strong>
                          <div className="mono-spec">{c.email}</div>
                        </td>
                        <td className="mono-spec">{c.phone || '—'} • PD {c.preferred_pd || '—'}</td>
                        <td>{c.order_count}</td>
                        <td><strong>{formatCAD(c.lifetime_value_cad)}</strong></td>
                        <td>
                          <span className={c.is_active ? 'badge badge-teal' : 'badge'}>
                            {c.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-action-group">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleInspectCustomer(c.user_id)}>
                              <Eye size={13} /> Details &amp; Edit
                            </button>
                            <button type="button" className="icon-btn" onClick={() => handleDeleteCustomer(c.user_id, c.email)} title="Delete Customer">
                              <Trash2 size={14} color="var(--danger)" />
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

          {/* ================= 9. HOMEPAGE CMS & BANNER MEDIA ================= */}
          {tab === 'cms' && (
            <div className="card-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                <div>
                  <span className="eyebrow">LIVE HOMEPAGE SECTIONS &amp; BANNERS</span>
                  <h2 className="h-card" style={{ margin: '2px 0 0' }}>Homepage CMS ({sections.length} Sections)</h2>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setNewSectionForm((p) => ({ ...p, open: !p.open }))}>
                  <Plus size={14} /> Add Custom Section
                </button>
              </div>

              {newSectionForm.open && (
                <form onSubmit={handleCreateSection} style={{ padding: 16, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 8, marginBottom: 18 }}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field"><label>Section Key (slug) *</label><input className="input" required placeholder="e.g. seasonal_promo" value={newSectionForm.section_key} onChange={(e) => setNewSectionForm({ ...newSectionForm, section_key: e.target.value })} /></div>
                    <div className="field"><label>Eyebrow</label><input className="input" value={newSectionForm.eyebrow} onChange={(e) => setNewSectionForm({ ...newSectionForm, eyebrow: e.target.value })} /></div>
                    <div className="field"><label>Headline Title *</label><input className="input" required value={newSectionForm.title} onChange={(e) => setNewSectionForm({ ...newSectionForm, title: e.target.value })} /></div>
                    <div className="field"><label>Subtitle</label><input className="input" value={newSectionForm.subtitle} onChange={(e) => setNewSectionForm({ ...newSectionForm, subtitle: e.target.value })} /></div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={13} /> Upload Banner Image
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" style={{ display: 'none' }} onChange={async (e) => {
                        const url = await uploadAdminImage(e.target.files?.[0], 'new_sec');
                        if (url) setNewSectionForm((p) => ({ ...p, image_url: url }));
                      }} />
                    </label>
                    <span className="mono-spec">{newSectionForm.image_url}</span>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Create Section</button>
                </form>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {sections.map((sec, idx) => {
                  const imgKey = SECTION_IMAGE_FIELD[sec.section_key] || (sec.content?.image_url !== undefined ? 'image_url' : null);
                  const secImgUrl = imgKey ? sec.content?.[imgKey] : null;
                  return (
                    <div key={sec.section_key} style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-ivory)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                        <span className="eyebrow">{sec.section_key.replace(/_/g, ' ')}</span>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <label style={{ fontSize: 12.5 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(sec.is_visible)}
                              onChange={(e) => {
                                const next = [...sections];
                                next[idx] = { ...sec, is_visible: e.target.checked };
                                setSections(next);
                              }}
                            /> Visible
                          </label>
                          <button type="button" className="icon-btn" onClick={() => handleDeleteSection(sec.section_key)} title="Delete Section">
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </div>

                      {imgKey && (
                        <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
                          <img
                            src={secImgUrl || '/assets/images/hero-portrait.jpg'}
                            alt={sec.title}
                            style={{ width: 120, height: 74, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                          />
                          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                            <Upload size={13} />{' '}
                            {uploadingKey === `sec_${sec.section_key}` ? 'Uploading...' : 'Upload Section Image'}
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp"
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const url = await uploadAdminImage(e.target.files?.[0], `sec_${sec.section_key}`);
                                if (url) {
                                  const next = [...sections];
                                  next[idx] = { ...sec, content: { ...(sec.content || {}), [imgKey]: url } };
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
                              next[idx] = { ...sec, content: { ...(sec.content || {}), [imgKey]: e.target.value } };
                              setSections(next);
                            }}
                          />
                        </div>
                      )}

                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Eyebrow</label>
                          <input className="input" value={sec.eyebrow || ''} onChange={(e) => { const n = [...sections]; n[idx] = { ...sec, eyebrow: e.target.value }; setSections(n); }} />
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Headline Title</label>
                          <input className="input" value={sec.title || ''} onChange={(e) => { const n = [...sections]; n[idx] = { ...sec, title: e.target.value }; setSections(n); }} />
                        </div>
                      </div>
                      <div className="field" style={{ marginBottom: 10 }}>
                        <label>Subtitle</label>
                        <input className="input" value={sec.subtitle || ''} onChange={(e) => { const n = [...sections]; n[idx] = { ...sec, subtitle: e.target.value }; setSections(n); }} />
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveSection(sections[idx])}>
                        <Save size={13} /> Save Section Live
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 10. INBOX & NEWSLETTER SUBSCRIBERS ================= */}
          {tab === 'inbox' && (
            <div className="grid-2" style={{ gap: 22, alignItems: 'start' }}>
              <div className="card-box">
                <h2 className="h-card" style={{ marginBottom: 14 }}>Concierge Messages ({contactMessages.length})</h2>
                {contactMessages.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>No inquiries yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {contactMessages.map((m) => (
                      <div key={m.id} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <strong>{m.subject}</strong>
                          <div className="admin-action-group">
                            <button type="button" className="btn btn-primary btn-sm" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => setDetailMessage(m)}>
                              <Eye size={12} /> {m.admin_reply ? 'View / Edit Reply' : 'Respond'}
                            </button>
                            <button type="button" className="icon-btn" onClick={() => handleDeleteMessage(m.id)} title="Delete Message">
                              <Trash2 size={14} color="var(--danger)" />
                            </button>
                          </div>
                        </div>
                        <div className="mono-spec" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span>{m.full_name} • {m.email}</span>
                          <span className={m.status === 'resolved' ? 'badge badge-teal' : 'badge'}>{m.status}</span>
                          {m.admin_reply && <span className="badge badge-teal">Replied ✓</span>}
                        </div>
                        <p style={{ margin: '8px 0 0', fontSize: 13 }}>{m.message}</p>
                        {m.admin_reply && (
                          <div style={{ marginTop: 8, padding: '8px 10px', background: '#f0fdf9', borderLeft: '3px solid var(--accent)', borderRadius: 4, fontSize: 12.5 }}>
                            <strong style={{ color: 'var(--accent)' }}>Admin Reply:</strong> {m.admin_reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-box">
                <h2 className="h-card" style={{ marginBottom: 12 }}>Newsletter Subscribers ({subscribers.length})</h2>
                <form onSubmit={handleAddSubscriber} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  <input
                    type="email"
                    className="input"
                    style={{ minHeight: 38, flex: 1 }}
                    placeholder="Add subscriber email..."
                    value={newSubscriberEmail}
                    onChange={(e) => setNewSubscriberEmail(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm"><Plus size={13} /> Add</button>
                </form>
                {subscribers.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>No subscribers yet.</p>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Email</th>
                          <th>Source</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subscribers.map((s) => (
                          <tr key={s.id}>
                            <td><strong>{s.email}</strong></td>
                            <td><span className="badge">{s.source}</span></td>
                            <td>
                              <button type="button" className="icon-btn" onClick={() => handleDeleteSubscriber(s.id, s.email)} title="Remove Subscriber">
                                <Trash2 size={14} color="var(--danger)" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= 10B. LIVE EMAIL & SMTP CONFIGURATION ================= */}
          {tab === 'smtp' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 1fr)', gap: 22, alignItems: 'start' }} className="grid-2">
              <form onSubmit={handleSaveSmtp} className="card-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <span className="eyebrow">AUTOMATED TRANSACTIONAL EMAILS</span>
                    <h2 className="h-card" style={{ margin: '2px 0 0' }}>
                      SMTP Server Configuration
                    </h2>
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: smtpForm.enabled && smtpForm.configured ? '#ecfdf5' : '#fffaeb',
                      color: smtpForm.enabled && smtpForm.configured ? '#0e4d45' : '#b54708',
                    }}
                  >
                    {smtpForm.enabled && smtpForm.configured ? 'SMTP LIVE & ACTIVE' : smtpForm.configured ? 'CONFIGURED (PAUSED)' : 'NOT CONFIGURED'}
                  </span>
                </div>

                {/* 1-Click Provider Presets */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 7 }}>
                    Quick Provider Setup
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[
                      ['gmail', 'Gmail (587)'],
                      ['hostinger', 'Hostinger (465)'],
                      ['outlook', 'Outlook / M365 (587)'],
                      ['zoho', 'Zoho Mail (465)'],
                      ['custom', 'Custom SMTP'],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '5px 10px', fontSize: 11.5 }}
                        onClick={() => applySmtpPreset(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Enable Live SMTP Switch */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: smtpForm.enabled ? '#f0fdf9' : 'var(--bg-ivory)',
                    border: smtpForm.enabled ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    marginBottom: 16,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(smtpForm.enabled)}
                    onChange={(e) => setSmtpForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                    style={{ width: 17, height: 17, accentColor: 'var(--accent)' }}
                  />
                  <div>
                    <strong style={{ fontSize: 13.5, display: 'block' }}>
                      Enable Live SMTP Email Delivery
                    </strong>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      Automatically sends order receipts, contact replies, inquiry alerts &amp; password resets.
                    </span>
                  </div>
                </label>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-host">SMTP Host *</label>
                    <input
                      id="smtp-host"
                      className="input"
                      placeholder="smtp.gmail.com"
                      value={smtpForm.host}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, host: e.target.value }))}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-port">SMTP Port *</label>
                    <input
                      id="smtp-port"
                      type="number"
                      className="input"
                      placeholder="587"
                      value={smtpForm.port}
                      onChange={(e) => {
                        const portVal = Number(e.target.value) || 587;
                        setSmtpForm((prev) => ({
                          ...prev,
                          port: e.target.value,
                          secure: portVal === 465,
                        }));
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-secure">Encryption / Security</label>
                    <select
                      id="smtp-secure"
                      className="select"
                      value={smtpForm.secure ? 'ssl' : 'tls'}
                      onChange={(e) =>
                        setSmtpForm((prev) => ({
                          ...prev,
                          secure: e.target.value === 'ssl',
                          port: e.target.value === 'ssl' ? 465 : 587,
                        }))
                      }
                    >
                      <option value="tls">STARTTLS (Port 587 — Recommended)</option>
                      <option value="ssl">SSL / TLS (Port 465)</option>
                    </select>
                  </div>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-user">SMTP Username / Email *</label>
                    <input
                      id="smtp-user"
                      className="input"
                      placeholder="orders@eyefinity.ca"
                      value={smtpForm.user}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, user: e.target.value }))}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 4, gridColumn: '1 / -1' }}>
                    <label htmlFor="smtp-pass">
                      SMTP Password / App Password *{' '}
                      {smtpForm.has_password && (
                        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                          (Saved securely — leave blank to keep existing)
                        </span>
                      )}
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        id="smtp-pass"
                        type={showSmtpPass ? 'text' : 'password'}
                        className="input"
                        style={{ flex: 1 }}
                        placeholder={smtpForm.has_password ? '•••••••••••• (saved)' : 'Enter SMTP password or Gmail 16-char App Password'}
                        value={smtpForm.pass}
                        onChange={(e) => setSmtpForm((prev) => ({ ...prev, pass: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowSmtpPass((v) => !v)}
                        title={showSmtpPass ? 'Hide password' : 'Show password'}
                      >
                        {showSmtpPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-from-name">Sender Display Name</label>
                    <input
                      id="smtp-from-name"
                      className="input"
                      placeholder="EYEFINITY Optical Atelier"
                      value={smtpForm.from_name}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, from_name: e.target.value }))}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 4 }}>
                    <label htmlFor="smtp-from-email">Sender Email (From)</label>
                    <input
                      id="smtp-from-email"
                      type="email"
                      className="input"
                      placeholder="orders@eyefinity.ca"
                      value={smtpForm.from_email}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, from_email: e.target.value }))}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 4, gridColumn: '1 / -1' }}>
                    <label htmlFor="smtp-admin-alert">Admin Alert Email (Receives New Orders &amp; Contact Inquiries)</label>
                    <input
                      id="smtp-admin-alert"
                      type="email"
                      className="input"
                      placeholder="owner@eyefinity.ca"
                      value={smtpForm.admin_notify_email}
                      onChange={(e) =>
                        setSmtpForm((prev) => ({ ...prev, admin_notify_email: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }} disabled={smtpSaving}>
                  <Save size={15} /> {smtpSaving ? 'Saving SMTP...' : 'Save SMTP Configuration'}
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                {/* Live SMTP Test Card */}
                <form onSubmit={handleSendSmtpTest} className="card-box">
                  <span className="eyebrow">LIVE CONNECTION CHECK</span>
                  <h3 className="h-card" style={{ margin: '2px 0 8px' }}>
                    Send Test Email
                  </h3>
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 0 }}>
                    Enter any email address to verify your SMTP credentials and deliver a real test message immediately.
                  </p>
                  <div className="field">
                    <label htmlFor="smtp-test-to">Recipient Email *</label>
                    <input
                      id="smtp-test-to"
                      type="email"
                      required
                      className="input"
                      placeholder="your-email@example.com"
                      value={smtpTestEmail}
                      onChange={(e) => setSmtpTestEmail(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-accent btn-full" disabled={smtpTesting}>
                    <Send size={14} /> {smtpTesting ? 'Verifying & Sending...' : 'Verify & Send Test Email'}
                  </button>
                  {smtpTestResult && (
                    <div
                      className={smtpTestResult.ok ? 'alert alert-info' : 'alert alert-error'}
                      style={{ marginTop: 12, marginBottom: 0, fontSize: 12.5 }}
                    >
                      {smtpTestResult.message}
                    </div>
                  )}
                </form>

                {/* Active Email Triggers Overview */}
                <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                  <span className="eyebrow">AUTOMATICALLY CONNECTED FLOWS</span>
                  <h3 className="h-card" style={{ margin: '2px 0 10px', fontSize: '1.15rem' }}>
                    What Works Once Enabled
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-body)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <li><strong>Order Confirmation Receipts</strong> sent automatically to every customer after checkout (+ copy to Admin Alert Email).</li>
                    <li><strong>Contact Inquiry Replies</strong> emailed directly to the customer whenever you reply inside <em>Inbox &amp; Subscribers</em>.</li>
                    <li><strong>New Inquiry Alerts</strong> emailed to Admin whenever someone submits the <code>/contact</code> form.</li>
                    <li><strong>Password Reset Emails</strong> delivered automatically from <code>/forgot-password</code>.</li>
                  </ul>
                  <div style={{ marginTop: 12, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    <strong>Tip for Gmail:</strong> Enable 2-Step Verification in Google Account &rarr; create a 16-character <strong>App Password</strong> and paste it above.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 10B. WHATSAPP CLICK-TO-CHAT MANAGER ================= */}
          {tab === 'whatsapp' && (() => {
            const cleanWaDigits = String(settingsDraft.whatsapp_number || '').replace(/\D/g, '').slice(0, 20);
            const waMsg =
              settingsDraft.whatsapp_default_message ||
              'Hello EYEFINITY, I would like assistance choosing frames or prescription lenses.';
            const waLabel = settingsDraft.whatsapp_button_label || 'WhatsApp Concierge';
            const liveWaUrl = cleanWaDigits
              ? `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(waMsg)}`
              : '';
            return (
              <div className="grid-2" style={{ gap: 22, alignItems: 'start' }}>
                <form onSubmit={(e) => handleSaveWhatsApp(e, false)} className="card-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                    <div>
                      <span className="eyebrow">FLOATING STOREFRONT CHAT BUTTON</span>
                      <h2 className="h-card" style={{ margin: '2px 0 0' }}>
                        WhatsApp Business Configuration
                      </h2>
                    </div>
                    <span
                      className={cleanWaDigits ? 'badge badge-teal' : 'badge'}
                      style={{ fontSize: 11, fontWeight: 700 }}
                    >
                      {cleanWaDigits ? `LIVE (+${cleanWaDigits})` : 'NOT SET'}
                    </span>
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--ink-body)', marginTop: 0, marginBottom: 16 }}>
                    Add or change your WhatsApp number anytime. Saving immediately updates the floating WhatsApp button across the entire EYEFINITY website so customers open a direct WhatsApp chat with your number.
                  </p>

                  <div className="field">
                    <label htmlFor="wa-number">WhatsApp Number (Include Country Code) *</label>
                    <input
                      id="wa-number"
                      className="input"
                      placeholder="e.g. +1 416 555 0199 or +92 300 1234567"
                      value={settingsDraft.whatsapp_number ?? ''}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, whatsapp_number: e.target.value }))
                      }
                    />
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'block', marginTop: 4 }}>
                      {cleanWaDigits
                        ? `Formatted international digits for WhatsApp link: +${cleanWaDigits}`
                        : 'Enter digits with country code (spaces, dashes, and + are cleaned automatically).'}
                    </span>
                  </div>

                  <div className="field">
                    <label htmlFor="wa-label">Floating Button Label</label>
                    <input
                      id="wa-label"
                      className="input"
                      placeholder="WhatsApp Concierge"
                      value={settingsDraft.whatsapp_button_label ?? 'WhatsApp Concierge'}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, whatsapp_button_label: e.target.value }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="wa-msg">Pre-filled Support Message</label>
                    <textarea
                      id="wa-msg"
                      className="textarea"
                      rows={3}
                      placeholder="Hello EYEFINITY, I would like assistance choosing frames or prescription lenses."
                      value={settingsDraft.whatsapp_default_message ?? ''}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, whatsapp_default_message: e.target.value }))
                      }
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                    <button type="submit" className="btn btn-primary" disabled={whatsappSaving}>
                      <Save size={15} /> {whatsappSaving ? 'Saving...' : 'Save WhatsApp Number Live'}
                    </button>
                    {cleanWaDigits && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
                        disabled={whatsappSaving}
                        onClick={() => handleSaveWhatsApp(null, true)}
                      >
                        <Trash2 size={14} /> Remove Number
                      </button>
                    )}
                  </div>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                    <span className="eyebrow">LIVE STOREFRONT PREVIEW &amp; TEST</span>
                    <h3 className="h-card" style={{ margin: '4px 0 10px' }}>
                      Direct Click-to-Chat Link
                    </h3>
                    {liveWaUrl ? (
                      <>
                        <div
                          style={{
                            padding: '10px 12px',
                            background: '#ffffff',
                            border: '1px solid var(--border)',
                            borderRadius: 6,
                            fontSize: 12,
                            fontFamily: 'var(--font-mono)',
                            wordBreak: 'break-all',
                            marginBottom: 14,
                            color: 'var(--ink-body)',
                          }}
                        >
                          {liveWaUrl}
                        </div>
                        <a
                          href={liveWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-accent btn-full"
                          style={{ background: '#0d6b5f' }}
                        >
                          <MessageCircle size={16} /> Test Open WhatsApp Chat ({waLabel}) <ExternalLink size={14} />
                        </a>
                      </>
                    ) : (
                      <div className="alert alert-warn" style={{ marginBottom: 0, fontSize: 13 }}>
                        No WhatsApp number saved yet. Enter a number with country code on the left and click <strong>Save WhatsApp Number Live</strong> to activate instant chat.
                      </div>
                    )}
                  </div>

                  <div className="card-box">
                    <span className="eyebrow">HOW IT WORKS</span>
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, color: 'var(--ink-body)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <li>Appears in the bottom-right corner on every customer page (Home, Shop, Product Details, Cart, Checkout, Virtual Try-On).</li>
                      <li>Clicking opens <strong>WhatsApp Web</strong> on desktop or the <strong>WhatsApp App</strong> on mobile with your pre-filled message ready to send.</li>
                      <li>Update or replace the number anytime from this dashboard — zero code changes required.</li>
                    </ul>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ================= 11. STORE SETTINGS ================= */}
          {tab === 'settings' && (
            <div className="card-box" style={{ maxWidth: 860 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <div>
                  <span className="eyebrow">GLOBAL STORE CONFIGURATION</span>
                  <h2 className="h-card" style={{ margin: '2px 0 0' }}>
                    Brand, WhatsApp, Shipping, Tax &amp; Policies
                  </h2>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setNewSettingForm((p) => ({ ...p, open: !p.open }))}>
                  <Plus size={13} /> Add Setting Key
                </button>
              </div>

              {newSettingForm.open && (
                <form onSubmit={handleAddCustomSetting} style={{ padding: 14, background: 'var(--bg-ivory)', border: '1.5px solid var(--accent)', borderRadius: 8, marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input className="input" style={{ flex: '1 1 180px', minHeight: 38 }} required placeholder="setting_key (e.g. promo_banner_text)" value={newSettingForm.key} onChange={(e) => setNewSettingForm({ ...newSettingForm, key: e.target.value })} />
                  <input className="input" style={{ flex: '2 1 220px', minHeight: 38 }} required placeholder="Value" value={newSettingForm.value} onChange={(e) => setNewSettingForm({ ...newSettingForm, value: e.target.value })} />
                  <button type="submit" className="btn btn-primary btn-sm"><Save size={13} /> Add</button>
                </form>
              )}

              <form onSubmit={handleSaveSettings}>
                <div className="alert alert-info" style={{ fontSize: 13 }}>
                  Enter the confirmed WhatsApp number in international digits only (e.g. <code>14165550199</code>) to activate click-to-chat across all storefront pages.
                </div>

                <div className="grid-2" style={{ gap: 14 }}>
                  {settingsList.map((row) => (
                    <div className="field" key={row.setting_key} style={{ marginBottom: 6 }}>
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
                        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{row.description}</span>
                      )}
                    </div>
                  ))}
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
                  <Save size={15} /> Save All Store Settings Live
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* ALL RICH DETAIL MODALS */}
      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProductId(null)}
        onEdit={openEditProduct}
        onDelete={handleDeleteProduct}
        onReload={loadAllAdmin}
        notify={notify}
      />
      <OrderDetailModal
        order={detailOrder}
        onClose={() => setDetailOrderId(null)}
        onUpdateOrder={handleUpdateOrder}
        onDeleteOrder={handleDeleteOrder}
      />
      <PrescriptionDetailModal
        rx={detailRx}
        onClose={() => setDetailRx(null)}
        onUpdateRx={handleUpdateRx}
        onDeleteRx={handleDeleteRx}
      />
      <LensRepDetailModal
        reqItem={detailLensRep}
        onClose={() => setDetailLensRep(null)}
        onUpdate={handleUpdateLensRep}
        onDelete={handleDeleteLensRep}
      />
      <CustomerDetailModal
        detail={detailCustomer}
        onClose={() => setDetailCustomer(null)}
        onSaveCustomer={handleSaveCustomer}
        onDeleteCustomer={handleDeleteCustomer}
        onInspectOrder={(o) => setDetailOrderId(o.id)}
      />
      <MessageDetailModal
        msg={detailMessage}
        onClose={() => setDetailMessage(null)}
        onSaveReply={async (id, payload) => {
          const res = await apiRequest(`/api/admin/contact-messages/${id}`, {
            method: 'PATCH',
            body: payload,
          });
          notify('Response saved to inquiry.');
          await loadAllAdmin();
          if (res?.message) setDetailMessage(res.message);
        }}
        onDelete={handleDeleteMessage}
      />
    </>
  );
}
