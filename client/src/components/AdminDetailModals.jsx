import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  Package,
  Phone,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { compressImageFileForUpload } from '../utils/faceLandmarkerPool';

function ModalShell({ title, eyebrow, onClose, maxWidth = 760, children, footer }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="overlay-backdrop"
      style={{ zIndex: 1300, padding: 14 }}
      onClick={onClose}
    >
      <div
        className="modal-panel"
        style={{
          maxWidth,
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            background: '#ffffff',
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2 style={{ margin: '2px 0 0', fontSize: 19, fontFamily: 'var(--font-serif)' }}>
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close detail modal"
            style={{ borderRadius: '50%', flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {children}
        </div>

        {footer && (
          <div
            style={{
              padding: '14px 22px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-ivory)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              flexShrink: 0,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* 1. PRODUCT DETAIL MODAL (Full Inventory Control + Gallery Upload/Primary/Delete + Specs) */
export function ProductDetailModal({
  product,
  onClose,
  onEdit,
  onDelete,
  onReload,
  notify,
}) {
  const [busy, setBusy] = useState(false);
  const [invStock, setInvStock] = useState(25);
  const [invSold, setInvSold] = useState(0);
  const [invThresh, setInvThresh] = useState(5);
  const [refProductId, setRefProductId] = useState('');
  const [refModelNo, setRefModelNo] = useState('');

  useEffect(() => {
    if (product) {
      setInvStock(Number(product.stock_quantity ?? 25));
      setInvSold(Number(product.sold_count ?? 0));
      setInvThresh(Number(product.low_stock_threshold ?? 5));
      setRefProductId(product.product_code || '');
      setRefModelNo(product.model_no || product.sku || '');
    }
  }, [product]);

  if (!product) return null;

  const handleSaveRefIds = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: {
          product_code: refProductId.trim(),
          model_no: refModelNo.trim(),
        },
      });
      notify?.('Product ID & Model No. saved and updated live on storefront.');
      await onReload?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStock = async (overrideBody = null) => {
    setBusy(true);
    try {
      await apiRequest(`/api/admin/products/${product.id}/stock`, {
        method: 'PATCH',
        body: overrideBody || {
          stock_quantity: Math.max(0, Number(invStock) || 0),
          sold_count: Math.max(0, Number(invSold) || 0),
          low_stock_threshold: Math.max(0, Number(invThresh) || 0),
        },
      });
      notify?.('Product inventory updated.');
      await onReload?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadGalleryImage = async (file, isPrimary = false) => {
    if (!file) return;
    setBusy(true);
    try {
      const optimized = await compressImageFileForUpload(file, 1000, 0.88);
      const fd = new FormData();
      fd.append('image', optimized);
      fd.append('is_primary', isPrimary ? 'true' : 'false');
      await apiRequest(`/api/admin/products/${product.id}/images`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      notify?.('Product image uploaded.');
      await onReload?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSetPrimary = async (imageId) => {
    setBusy(true);
    try {
      await apiRequest(`/api/admin/products/${product.id}/images/${imageId}/primary`, {
        method: 'PATCH',
      });
      notify?.('Primary image updated.');
      await onReload?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!window.confirm('Remove this image from the product gallery?')) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/products/${product.id}/images/${imageId}`, {
        method: 'DELETE',
      });
      notify?.('Gallery image removed.');
      await onReload?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      eyebrow={`PRODUCT ID: ${product.product_code || product.id} • MODEL NO: ${product.model_no || product.sku}`}
      title={product.name}
      onClose={onClose}
      maxWidth={820}
      footer={
        <>
          <a
            href={`/product/${product.slug}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
          >
            <ExternalLink size={14} /> View Live Product
          </a>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
              onClick={() => {
                onClose?.();
                onDelete?.(product.id, product.name);
              }}
            >
              <Trash2 size={14} /> Delete
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onClose?.();
                onEdit?.(product);
              }}
            >
              <Edit3 size={14} /> Edit Product
            </button>
          </div>
        </>
      }
    >
      {/* Top Preview + Specs */}
      <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--border)',
            borderRadius: 8,
            overflow: 'hidden',
            aspectRatio: '4 / 3',
          }}
        >
          <img
            src={product.primary_image}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className={product.is_visible ? 'badge badge-teal' : 'badge'}>
              {product.is_visible ? 'Visible Live' : 'Hidden'}
            </span>
            {product.is_featured ? <span className="badge badge-teal">Featured</span> : null}
            {product.tryon_supported ? <span className="badge">AR Try-On Active</span> : null}
            {product.badge ? <span className="badge">{product.badge}</span> : null}
          </div>

          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)' }}>
            {formatCAD(product.price_cad)}
          </div>

          <div style={{ color: 'var(--ink-body)' }}>{product.description || product.subtitle}</div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 8,
              padding: 12,
              background: 'var(--bg-ivory)',
              borderRadius: 6,
              border: '1px solid var(--border)',
              fontSize: 12.5,
            }}
          >
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>PRODUCT ID</span>
              <strong style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                {product.product_code || product.id}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>MODEL NO.</span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{product.model_no || product.sku}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>CATEGORY</span>
              <strong>{product.category_name}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>SHAPE</span>
              <strong>{product.shape_name || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>MEASUREMENTS</span>
              <strong>{product.measurement_code || 'Standard'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>MATERIAL</span>
              <strong>{product.material || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>FIT / WIDTH</span>
              <strong>{product.fit_category} • {product.frame_width_mm || '—'}mm</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 10.5 }}>TRY-ON STYLE</span>
              <strong>{product.tryon_style_key || 'rectangle'}</strong>
            </div>
          </div>

          {/* Interactive Frame Size Radio + Show/Hide Sizes + Show/Hide Color Swatches */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6 }}>
                PRIMARY FRAME SIZE &amp; VISIBLE SIZES (SMALL / MEDIUM / LARGE / XL)
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {['Small', 'Medium', 'Large'].map((sz) => {
                  const isPrimary = (product.default_size || product.fit_category || 'Medium') === sz;
                  return (
                    <label
                      key={sz}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: 6,
                        border: `1.5px solid ${isPrimary ? 'var(--accent)' : 'var(--border)'}`,
                        background: isPrimary ? '#ecfdf5' : '#fff',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name={`modal_primary_size_${product.id}`}
                        checked={isPrimary}
                        disabled={busy}
                        onChange={async () => {
                          setBusy(true);
                          try {
                            const curr = Array.isArray(product.available_sizes) ? product.available_sizes : ['Small', 'Medium', 'Large'];
                            const nextAvail = curr.includes(sz) ? curr : [...curr, sz];
                            await apiRequest(`/api/admin/products/${product.id}/options`, {
                              method: 'PATCH',
                              body: { default_size: sz, available_sizes: nextAvail },
                            });
                            notify?.(`Primary size updated to ${sz}.`);
                            await onReload?.();
                          } catch (err) {
                            notify?.(err.message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />
                      <strong>{sz}</strong>
                    </label>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['Small', 'Medium', 'Large', 'XL'].map((sz) => {
                  const curr = Array.isArray(product.available_sizes) ? product.available_sizes : ['Small', 'Medium', 'Large'];
                  const shown = curr.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={busy || (shown && curr.length <= 1)}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const next = shown ? curr.filter((s) => s !== sz) : [...curr, sz];
                          await apiRequest(`/api/admin/products/${product.id}/options`, {
                            method: 'PATCH',
                            body: { available_sizes: next },
                          });
                          notify?.(`Size ${sz} ${shown ? 'hidden' : 'shown'}.`);
                          await onReload?.();
                        } catch (err) {
                          notify?.(err.message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: `1px solid ${shown ? 'var(--accent)' : '#cbd5e1'}`,
                        background: shown ? '#eff8f6' : '#f1f5f9',
                        color: shown ? '#0e4d45' : '#64748b',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {sz}: {shown ? 'Shown' : 'Hidden'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6 }}>
                COLOR VARIANTS — CLICK TO SHOW / HIDE ({(product.variants || []).filter((v) => v.is_visible !== 0).length}/{(product.variants || []).length} VISIBLE)
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(product.variants || []).map((v) => {
                  const shown = v.is_visible !== 0;
                  const visibleCount = (product.variants || []).filter((item) => item.is_visible !== 0).length;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={busy || (shown && visibleCount <= 1)}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await apiRequest(`/api/admin/products/${product.id}/options`, {
                            method: 'PATCH',
                            body: { variant_visibility: [{ id: v.id, is_visible: !shown }] },
                          });
                          notify?.(`Color ${v.color_name} ${shown ? 'hidden' : 'shown'}.`);
                          await onReload?.();
                        } catch (err) {
                          notify?.(err.message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        borderRadius: 999,
                        border: `1px solid ${shown ? 'var(--accent)' : '#cbd5e1'}`,
                        background: shown ? '#fff' : '#f1f5f9',
                        opacity: shown ? 1 : 0.65,
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: v.color_hex,
                          border: '1px solid rgba(0,0,0,0.18)',
                        }}
                      />
                      <span>{v.color_name}</span>
                      <span style={{ fontSize: 10, color: shown ? 'var(--accent)' : '#64748b', fontWeight: 700 }}>
                        {shown ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Product ID & Model No. Editor */}
      <form
        onSubmit={handleSaveRefIds}
        style={{
          padding: 14,
          background: '#f8fafc',
          border: '1px solid var(--border)',
          borderRadius: 8,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr auto',
          gap: 10,
          alignItems: 'end',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 4 }}>
            PRODUCT ID (CATALOG CODE)
          </label>
          <input
            className="input"
            style={{ minHeight: 36, fontSize: 13 }}
            placeholder={`Default: ${product.id} (e.g. 127190)`}
            value={refProductId}
            onChange={(e) => setRefProductId(e.target.value)}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 4 }}>
            MODEL NO.
          </label>
          <input
            className="input"
            style={{ minHeight: 36, fontSize: 13 }}
            placeholder={`e.g. JJ E11078`}
            value={refModelNo}
            onChange={(e) => setRefModelNo(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-sm" style={{ minHeight: 36 }} disabled={busy}>
          <Save size={13} /> Save ID
        </button>
      </form>

      {/* Live Inventory & Stock Management Panel */}
      <div
        style={{
          padding: 14,
          background: '#f4fbf9',
          border: '1.5px solid rgba(14, 77, 69, 0.25)',
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <span className="eyebrow">INVENTORY &amp; STOCK VERIFICATION</span>
          <span
            className="badge"
            style={{
              background:
                product.stock_state === 'out_of_stock'
                  ? '#fef3f2'
                  : product.stock_state === 'low_stock'
                  ? '#fffaeb'
                  : '#ecfdf5',
              color:
                product.stock_state === 'out_of_stock'
                  ? '#b42318'
                  : product.stock_state === 'low_stock'
                  ? '#b54708'
                  : '#0e4d45',
            }}
          >
            {product.stock_state === 'out_of_stock'
              ? 'OUT OF STOCK'
              : product.stock_state === 'low_stock'
              ? 'LOW STOCK'
              : 'IN STOCK'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', fontWeight: 700 }}>TOTAL STOCK</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
              {Number(product.total_stock ?? (Number(product.stock_quantity ?? 25) + Number(product.sold_count ?? 0)))}
            </div>
          </div>
          <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', fontWeight: 700 }}>SOLD UNITS</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#0369a1' }}>
              {Number(product.sold_count ?? 0)}
            </div>
          </div>
          <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', fontWeight: 700 }}>REMAINING</div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 800,
                color:
                  Number(product.stock_quantity ?? 0) <= 0
                    ? '#b42318'
                    : Number(product.stock_quantity ?? 0) <= Number(product.low_stock_threshold ?? 5)
                    ? '#b54708'
                    : 'var(--accent)',
              }}
            >
              {Number(product.stock_quantity ?? 0)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field" style={{ marginBottom: 0, flex: '1 1 110px' }}>
            <label>Remaining Stock</label>
            <input
              type="number"
              min="0"
              className="input"
              style={{ minHeight: 36 }}
              value={invStock}
              onChange={(e) => setInvStock(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0, flex: '1 1 100px' }}>
            <label>Sold Count</label>
            <input
              type="number"
              min="0"
              className="input"
              style={{ minHeight: 36 }}
              value={invSold}
              onChange={(e) => setInvSold(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0, flex: '1 1 110px' }}>
            <label>Low-Stock Alert</label>
            <input
              type="number"
              min="0"
              className="input"
              style={{ minHeight: 36 }}
              value={invThresh}
              onChange={(e) => setInvThresh(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => handleSaveStock()}
          >
            <Save size={13} /> Save Stock
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Quick Restock:</span>
          {[5, 10, 25].map((qty) => (
            <button
              key={qty}
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              disabled={busy}
              onClick={() => handleSaveStock({ add_stock: qty })}
            >
              +{qty} Units
            </button>
          ))}
        </div>
      </div>

      {/* Product Gallery Images Manager */}
      <div
        style={{
          padding: 14,
          background: 'var(--bg-ivory)',
          border: '1px solid var(--border)',
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <span className="eyebrow">PRODUCT GALLERY IMAGES ({(product.images || []).length})</span>
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={13} /> {busy ? 'Uploading...' : 'Add Gallery Image'}
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              style={{ display: 'none' }}
              disabled={busy}
              onChange={(e) => handleUploadGalleryImage(e.target.files?.[0], false)}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: 10 }}>
          {(product.images || []).map((img) => (
            <div
              key={img.id}
              style={{
                background: '#fff',
                border: img.is_primary ? '2px solid var(--accent)' : '1px solid var(--border)',
                borderRadius: 6,
                overflow: 'hidden',
                padding: 6,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <img
                src={img.image_url}
                alt={img.alt_text || product.name}
                style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 4 }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                {img.is_primary ? (
                  <span className="badge badge-teal" style={{ fontSize: 9.5 }}>PRIMARY</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: '3px 7px', fontSize: 10.5 }}
                    disabled={busy}
                    onClick={() => handleSetPrimary(img.id)}
                  >
                    <Star size={11} /> Make Primary
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minWidth: 26, height: 26 }}
                  disabled={busy}
                  onClick={() => handleDeleteImage(img.id)}
                  title="Remove image"
                >
                  <Trash2 size={13} color="var(--danger)" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}

/* 2. ORDER DETAIL MODAL (Full Shipping, Items, Rx Download, Status & Notes Update, Delete) */
export function OrderDetailModal({ order, onClose, onUpdateOrder, onDeleteOrder }) {
  const [notes, setNotes] = useState(order?.admin_notes || '');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setNotes(order?.admin_notes || '');
  }, [order?.id, order?.admin_notes]);

  if (!order) return null;

  const addr = order.shipping_address || {};

  return (
    <ModalShell
      eyebrow={`ORDER DETAILS • ${order.created_at}`}
      title={`Order ${order.order_number}`}
      onClose={onClose}
      maxWidth={820}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
            onClick={() => {
              onClose?.();
              onDeleteOrder?.(order.id, order.order_number);
            }}
          >
            <Trash2 size={14} /> Delete Order
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      {/* Status Controls */}
      <div className="grid-2" style={{ gap: 12 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Fulfillment Status</label>
          <select
            className="select"
            value={order.order_status}
            onChange={(e) => onUpdateOrder?.(order.id, { order_status: e.target.value })}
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
              <option key={st} value={st}>
                {st.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>
            Payment Status ({order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'})
          </label>
          <select
            className="select"
            value={order.payment_status}
            onChange={(e) => onUpdateOrder?.(order.id, { payment_status: e.target.value })}
          >
            {['unpaid', 'pending_gateway_configuration', 'authorized', 'paid', 'refunded'].map(
              (ps) => (
                <option key={ps} value={ps}>
                  {ps.replace(/_/g, ' ')}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Customer & Shipping Cards */}
      <div className="grid-2" style={{ gap: 14 }}>
        <div className="card-box" style={{ padding: 14, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">CUSTOMER INFORMATION</span>
          <div style={{ marginTop: 8, fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong>{order.customer_name}</strong>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-body)' }}>
              <Mail size={13} /> {order.customer_email}
            </span>
            {order.customer_phone && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-body)' }}>
                <Phone size={13} /> {order.customer_phone}
              </span>
            )}
          </div>
        </div>

        <div className="card-box" style={{ padding: 14, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">SHIPPING ADDRESS</span>
          <div style={{ marginTop: 8, fontSize: 13.5, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
            <MapPin size={14} style={{ marginTop: 3, flexShrink: 0, color: 'var(--accent)' }} />
            <div>
              <div>{addr.line1 || '—'}</div>
              {addr.line2 && <div>{addr.line2}</div>}
              <div>
                {addr.city}, {addr.province} {addr.postal_code}
              </div>
              <div>{addr.country || 'Canada'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Items + Lenses + Rx */}
      <div>
        <span className="eyebrow" style={{ marginBottom: 8, display: 'inline-block' }}>
          ORDER ITEMS ({(order.items || []).length})
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(order.items || []).map((item) => (
            <div
              key={item.id}
              style={{
                padding: 12,
                border: '1px solid var(--border)',
                borderRadius: 6,
                background: '#fff',
                fontSize: 13,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <strong>{item.title}</strong> &times; {item.quantity}{' '}
                  {item.variant_name ? `(${item.variant_name})` : ''}
                  {item.configuration?.frameSize && (
                    <span
                      className="badge badge-teal"
                      style={{ marginLeft: 8, fontSize: 10.5, padding: '2px 8px', verticalAlign: 'middle' }}
                    >
                      Frame Size: {item.configuration.frameSize}
                    </span>
                  )}
                  {item.lens_type_name ? (
                    <div style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      Lens: {item.configuration?.lensPackageName || item.lens_type_name}
                    </div>
                  ) : (
                    <div style={{ color: 'var(--ink-muted)' }}>Frame Only (No Lenses)</div>
                  )}
                  {item.lens_coatings?.length > 0 && (
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      Coatings: {item.lens_coatings.map((c) => c.name).join(', ')}
                    </div>
                  )}
                  {item.od_sph && (
                    <div className="mono-spec" style={{ marginTop: 4 }}>
                      Rx: OD {item.od_sph}/{item.od_cyl || '0'}×{item.od_axis || '-'} | OS{' '}
                      {item.os_sph}/{item.os_cyl || '0'}×{item.os_axis || '-'} | PD{' '}
                      {item.pd_single || `${item.pd_right}/${item.pd_left}`}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong>{formatCAD(item.line_total_cad)}</strong>
                  {item.prescription_id && item.rx_filename && (
                    <div style={{ marginTop: 6 }}>
                      <a
                        href={`/api/prescriptions/${item.prescription_id}/file`}
                        className="btn btn-outline btn-sm"
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download size={12} /> Private Rx
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Totals & Internal Admin Notes */}
      <div className="grid-2" style={{ gap: 14, alignItems: 'start' }}>
        <div className="card-box" style={{ padding: 14, background: 'var(--bg-ivory)', fontSize: 13.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span>Subtotal</span>
            <span>{formatCAD(order.subtotal_cad)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span>Shipping</span>
            <span>{Number(order.shipping_cad) === 0 ? 'Complimentary' : formatCAD(order.shipping_cad)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span>Estimated Tax</span>
            <span>{formatCAD(order.tax_cad)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            <span>Total ({order.currency_code || 'CAD'})</span>
            <span>{formatCAD(order.total_cad)}</span>
          </div>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Internal Admin / Lab Notes</label>
          <textarea
            className="textarea"
            style={{ minHeight: 84 }}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add tracking number, lab verification note..."
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ alignSelf: 'flex-start', marginTop: 6 }}
            disabled={savingNotes}
            onClick={async () => {
              setSavingNotes(true);
              await onUpdateOrder?.(order.id, { admin_notes: notes });
              setSavingNotes(false);
            }}
          >
            <Save size={13} /> {savingNotes ? 'Saving...' : 'Save Notes'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* 3. PRESCRIPTION DETAIL MODAL */
export function PrescriptionDetailModal({ rx, onClose, onUpdateRx, onDeleteRx }) {
  const [status, setStatus] = useState(rx?.status || 'pending_review');
  const [notes, setNotes] = useState(rx?.review_notes || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(rx?.status || 'pending_review');
    setNotes(rx?.review_notes || '');
  }, [rx?.id, rx?.status, rx?.review_notes]);

  if (!rx) return null;

  return (
    <ModalShell
      eyebrow={`PRESCRIPTION #${rx.id} • ${rx.submission_method}`}
      title={rx.patient_name || rx.customer_email || 'Guest Prescription'}
      onClose={onClose}
      maxWidth={680}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
            onClick={() => {
              onClose?.();
              onDeleteRx?.(rx.id);
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onUpdateRx?.(rx.id, status, notes);
              setSaving(false);
              onClose?.();
            }}
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Review'}
          </button>
        </>
      }
    >
      <div className="grid-2" style={{ gap: 12, fontSize: 13 }}>
        <div className="card-box" style={{ padding: 12, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">RIGHT EYE (OD)</span>
          <div style={{ marginTop: 6 }}>
            SPH: <strong>{rx.od_sph || '—'}</strong> • CYL: <strong>{rx.od_cyl || '—'}</strong> •
            AXIS: <strong>{rx.od_axis || '—'}</strong> • ADD: <strong>{rx.od_add || '—'}</strong>
          </div>
        </div>
        <div className="card-box" style={{ padding: 12, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">LEFT EYE (OS)</span>
          <div style={{ marginTop: 6 }}>
            SPH: <strong>{rx.os_sph || '—'}</strong> • CYL: <strong>{rx.os_cyl || '—'}</strong> •
            AXIS: <strong>{rx.os_axis || '—'}</strong> • ADD: <strong>{rx.os_add || '—'}</strong>
          </div>
        </div>
      </div>

      <div style={{ fontSize: 13, display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        <div>
          PD: <strong>{rx.pd_single || (rx.pd_right ? `${rx.pd_right} / ${rx.pd_left}` : '—')} mm</strong>
        </div>
        <div>Rx Date: <strong>{rx.prescription_date || '—'}</strong></div>
        <div>Submitted: <strong>{String(rx.created_at || '').slice(0, 16)}</strong></div>
      </div>

      {rx.notes && (
        <div style={{ fontSize: 13, padding: 10, background: 'var(--bg-ivory)', borderRadius: 6 }}>
          <strong>Customer Notes:</strong> {rx.notes}
        </div>
      )}

      {rx.has_file && (
        <div>
          <a
            href={`/api/prescriptions/${rx.id}/file`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
          >
            <Download size={14} /> Download Private Rx File ({rx.original_filename})
          </a>
        </div>
      )}

      <div className="field" style={{ marginBottom: 0 }}>
        <label>Verification Status</label>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {['pending_upload', 'pending_review', 'verified', 'clarification_needed', 'rejected'].map(
            (st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ')}
              </option>
            )
          )}
        </select>
      </div>

      <div className="field" style={{ marginBottom: 0 }}>
        <label>Optician Review Notes</label>
        <textarea
          className="textarea"
          style={{ minHeight: 80 }}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </ModalShell>
  );
}

/* 4. LENS REPLACEMENT DETAIL MODAL */
export function LensRepDetailModal({ reqItem, onClose, onUpdate, onDelete }) {
  const [compat, setCompat] = useState(reqItem?.compatibility_status || 'pending_lab_inspection');
  const [status, setStatus] = useState(reqItem?.status || 'submitted');
  const [notes, setNotes] = useState(reqItem?.admin_notes || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCompat(reqItem?.compatibility_status || 'pending_lab_inspection');
    setStatus(reqItem?.status || 'submitted');
    setNotes(reqItem?.admin_notes || '');
  }, [reqItem]);

  if (!reqItem) return null;

  return (
    <ModalShell
      eyebrow={`LENS REPLACEMENT • ${reqItem.request_number}`}
      title={`${reqItem.frame_brand} ${reqItem.frame_model}`}
      onClose={onClose}
      maxWidth={700}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
            onClick={() => {
              onClose?.();
              onDelete?.(reqItem.id, reqItem.request_number);
            }}
          >
            <Trash2 size={14} /> Delete Request
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onUpdate?.(reqItem.id, {
                compatibility_status: compat,
                status,
                admin_notes: notes,
              });
              setSaving(false);
              onClose?.();
            }}
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </>
      }
    >
      <div className="grid-2" style={{ gap: 12, fontSize: 13.5 }}>
        <div className="card-box" style={{ padding: 12, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">CUSTOMER</span>
          <div style={{ marginTop: 6 }}>
            <strong>{reqItem.customer_name}</strong>
            <div>{reqItem.customer_email}</div>
            <div>{reqItem.customer_phone || '—'}</div>
          </div>
        </div>
        <div className="card-box" style={{ padding: 12, background: 'var(--bg-ivory)' }}>
          <span className="eyebrow">EXISTING FRAME &amp; LENS BUILD</span>
          <div style={{ marginTop: 6 }}>
            <div>
              {reqItem.frame_material} • {reqItem.frame_type} • Condition: {reqItem.frame_condition}
            </div>
            <div style={{ color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
              {reqItem.lens_type_name} (Est. {formatCAD(reqItem.estimated_total_cad)})
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Compatibility Review</label>
          <select className="select" value={compat} onChange={(e) => setCompat(e.target.value)}>
            <option value="pending_lab_inspection">Pending Lab Inspection</option>
            <option value="compatible">Compatible</option>
            <option value="requires_optician_call">Requires Optician Call</option>
            <option value="incompatible">Incompatible</option>
          </select>
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Workflow Status</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            {['submitted', 'awaiting_frame', 'lab_inspection', 'in_production', 'completed', 'cancelled'].map(
              (s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div className="field" style={{ marginBottom: 0 }}>
        <label>Lab / Admin Notes</label>
        <textarea
          className="textarea"
          style={{ minHeight: 80 }}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </ModalShell>
  );
}

/* 5. CUSTOMER DETAIL & EDIT MODAL */
export function CustomerDetailModal({
  detail,
  onClose,
  onSaveCustomer,
  onDeleteCustomer,
  onInspectOrder,
}) {
  const c = detail?.customer;
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    preferred_pd: '',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (c) {
      setForm({
        first_name: c.first_name || '',
        last_name: c.last_name || '',
        phone: c.phone || '',
        preferred_pd: c.preferred_pd || '',
        is_active: c.is_active !== 0,
      });
    }
  }, [c]);

  if (!detail || !c) return null;

  return (
    <ModalShell
      eyebrow={`CUSTOMER #${c.user_id} • ${c.email}`}
      title={`${c.first_name || ''} ${c.last_name || ''}`.trim() || c.email}
      onClose={onClose}
      maxWidth={760}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
            onClick={() => {
              onClose?.();
              onDeleteCustomer?.(c.user_id, c.email);
            }}
          >
            <Trash2 size={14} /> Delete Customer
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onSaveCustomer?.(c.user_id, form);
              setSaving(false);
              onClose?.();
            }}
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Customer Profile'}
          </button>
        </>
      }
    >
      <div className="grid-2" style={{ gap: 12 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>First Name</label>
          <input
            className="input"
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Last Name</label>
          <input
            className="input"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Phone</label>
          <input
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Preferred PD (mm)</label>
          <input
            className="input"
            value={form.preferred_pd}
            onChange={(e) => setForm({ ...form, preferred_pd: e.target.value })}
          />
        </div>
      </div>

      <label style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <input
          type="checkbox"
          checked={form.is_active}
          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
        />
        Account Active (can sign in &amp; place orders)
      </label>

      {/* Saved Addresses */}
      <div>
        <span className="eyebrow" style={{ display: 'block', marginBottom: 8 }}>
          SAVED ADDRESSES ({(detail.addresses || []).length})
        </span>
        {(detail.addresses || []).length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: 13, margin: 0 }}>No saved addresses.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {detail.addresses.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: 10,
                  background: 'var(--bg-ivory)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  fontSize: 12.5,
                }}
              >
                <strong>{a.label} — {a.recipient_name}</strong>
                <div>{a.line1}</div>
                <div>{a.city}, {a.province} {a.postal_code}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order History */}
      <div>
        <span className="eyebrow" style={{ display: 'block', marginBottom: 8 }}>
          ORDER HISTORY ({(detail.orders || []).length})
        </span>
        {(detail.orders || []).length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: 13, margin: 0 }}>No orders placed yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {detail.orders.map((o) => (
              <div
                key={o.id}
                style={{
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  fontSize: 13,
                }}
              >
                <div>
                  <strong>{o.order_number}</strong> • {formatCAD(o.total_cad)} •{' '}
                  <span className="badge badge-teal">{o.order_status.replace(/_/g, ' ')}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    onClose?.();
                    onInspectOrder?.(o);
                  }}
                >
                  <Eye size={13} /> View Order
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

/* 6. CONTACT MESSAGE DETAIL & RESPONSE MODAL */
export function MessageDetailModal({ msg, onClose, onSaveReply, onDelete }) {
  const [status, setStatus] = useState(msg?.status || 'new');
  const [replyText, setReplyText] = useState(msg?.admin_reply || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(msg?.status || 'new');
    setReplyText(msg?.admin_reply || '');
  }, [msg?.id, msg?.status, msg?.admin_reply]);

  if (!msg) return null;

  const mailtoBody =
    replyText.trim() ||
    `Hello ${msg.full_name},\n\nThank you for contacting EYEFINITY Optical Studio regarding "${msg.subject}".\n\n`;
  const mailtoHref = `mailto:${msg.email}?subject=${encodeURIComponent(
    `Re: ${msg.subject}`
  )}&body=${encodeURIComponent(mailtoBody)}`;

  return (
    <ModalShell
      eyebrow={`CLIENT INQUIRY • ${String(msg.created_at || '').slice(0, 16)}`}
      title={msg.subject}
      onClose={onClose}
      maxWidth={680}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: 'var(--danger)', borderColor: '#fecdca' }}
            onClick={() => {
              onClose?.();
              onDelete?.(msg.id);
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={mailtoHref} className="btn btn-outline btn-sm">
              <Mail size={14} /> Send in Email App
            </a>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                const nextStatus =
                  replyText.trim() && status === 'new' ? 'resolved' : status;
                await onSaveReply?.(msg.id, {
                  status: nextStatus,
                  admin_reply: replyText.trim(),
                });
                setSaving(false);
                onClose?.();
              }}
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Response'}
            </button>
          </div>
        </>
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 13.5 }}>
          <strong>{msg.full_name}</strong> ({msg.email}) {msg.phone ? `• ${msg.phone}` : ''}
        </div>
        <select
          className="select"
          style={{ width: 'auto', minHeight: 36, fontSize: 12.5 }}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="new">New</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div>
        <span className="eyebrow" style={{ display: 'block', marginBottom: 6 }}>
          CLIENT MESSAGE
        </span>
        <div
          style={{
            padding: 15,
            background: 'var(--bg-ivory)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            fontSize: 14,
            lineHeight: 1.65,
            whiteSpace: 'pre-wrap',
          }}
        >
          {msg.message}
        </div>
      </div>

      {msg.admin_reply && (
        <div
          style={{
            padding: 12,
            background: '#f0fdf9',
            border: '1px solid #a7f3d0',
            borderRadius: 8,
            fontSize: 13,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent)', fontWeight: 700, marginBottom: 4 }}>
            <CheckCircle2 size={14} /> Recorded Admin Response
            {msg.replied_at ? ` (${String(msg.replied_at).slice(0, 16)})` : ''}
          </div>
          <div style={{ whiteSpace: 'pre-wrap', color: 'var(--ink-body)' }}>{msg.admin_reply}</div>
        </div>
      )}

      <div className="field" style={{ marginBottom: 0 }}>
        <label htmlFor="admin-msg-reply">Your Response to Client</label>
        <textarea
          id="admin-msg-reply"
          className="textarea"
          style={{ minHeight: 110 }}
          placeholder="Type your response to this client query..."
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
        />
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          Clicking &ldquo;Save Response&rdquo; saves your reply to the database and marks the inquiry resolved. You can also click &ldquo;Send in Email App&rdquo; to email the client with this exact text.
        </span>
      </div>
    </ModalShell>
  );
}
