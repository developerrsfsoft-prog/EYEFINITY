import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  Glasses,
  Heart,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { apiRequest, formatCAD, getCachedApiResponse } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import InlineProductTryOn from '../components/InlineProductTryOn';
import LensSelectorDrawer from '../components/LensSelectorDrawer';
import { buildLiveLensPackages } from '../utils/lensPackages';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const variantIdParam = Number(searchParams.get('variant'));
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist, notify } = useApp();

  const initialCached = getCachedApiResponse(`/api/catalog/products/${slug}`);
  const initialProduct = initialCached?.product || null;
  const initialVariant =
    initialProduct?.variants?.find((v) => v.id === variantIdParam) ||
    initialProduct?.variants?.[0] ||
    null;
  const initialLensesCache = getCachedApiResponse('/api/catalog/lenses');

  const [product, setProduct] = useState(initialProduct);
  const [related, setRelated] = useState(initialCached?.related || []);
  const [activeImage, setActiveImage] = useState(initialProduct?.primary_image || '');
  const [selectedVariant, setSelectedVariant] = useState(initialVariant);
  const [lensData, setLensData] = useState(
    initialLensesCache || { lensTypes: [], lensCoatings: [] }
  );
  // 'frame-only' | one of the 5 curated lens package IDs
  const [selectedPackageId, setSelectedPackageId] = useState('frame-only');
  const [rxMode, setRxMode] = useState('rx_later'); // 'rx_later' | 'zero_power' | 'manual' | 'upload'
  const [manualRx, setManualRx] = useState({
    patient_name: '',
    od_sph: '-1.50',
    od_cyl: '0.00',
    od_axis: '',
    od_add: '+1.50',
    os_sph: '-1.25',
    os_cyl: '0.00',
    os_axis: '',
    os_add: '+1.50',
    pd_single: '63.0',
    prescription_date: new Date().toISOString().slice(0, 10),
  });
  const [savedRx, setSavedRx] = useState(null);
  const [photochromicDark, setPhotochromicDark] = useState(true);
  const [lensDrawerOpen, setLensDrawerOpen] = useState(false);
  const [addingBusy, setAddingBusy] = useState(false);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const tryOnRef = useRef(null);

  useEffect(() => {
    apiRequest('/api/catalog/lenses')
      .then((res) => setLensData(res || { lensTypes: [], lensCoatings: [] }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const endpoint = `/api/catalog/products/${slug}`;
    const cached = getCachedApiResponse(endpoint);
    if (cached?.product) {
      setProduct(cached.product);
      setRelated(cached.related || []);
      setActiveImage(cached.product.primary_image);
      const matched =
        cached.product.variants?.find((v) => v.id === variantIdParam) ||
        cached.product.variants?.[0] ||
        null;
      setSelectedVariant(matched);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    setError('');
    apiRequest(endpoint)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        setRelated(res.related || []);
        setActiveImage(res.product.primary_image);
        const matchedVariant =
          res.product.variants?.find((v) => v.id === variantIdParam) ||
          res.product.variants?.[0] ||
          null;
        setSelectedVariant(matchedVariant);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, variantIdParam]);

  const lensPackages = useMemo(
    () => buildLiveLensPackages(lensData.lensTypes, lensData.lensCoatings),
    [lensData.lensTypes, lensData.lensCoatings]
  );

  const selectedLensPkg = useMemo(
    () =>
      selectedPackageId === 'frame-only'
        ? null
        : lensPackages.find((p) => p.id === selectedPackageId) || null,
    [lensPackages, selectedPackageId]
  );

  // Keep rxMode valid when switching between zero-power-capable and Rx-only lenses
  useEffect(() => {
    if (selectedLensPkg && !selectedLensPkg.supportsZeroPower && rxMode === 'zero_power') {
      setRxMode('rx_later');
    }
  }, [selectedLensPkg, rxMode]);

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
        Loading frame details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container section" style={{ textAlign: 'center' }}>
        <h1 className="h-section">Frame Not Found</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>{error || 'This product is unavailable.'}</p>
        <Link to="/shop" className="btn btn-primary">Return to Shop</Link>
      </div>
    );
  }

  const isWished = wishlist.productIds.includes(product.id);
  const isEyewear = product.product_type === 'eyeglasses' || product.product_type === 'sunglasses';
  const isOpticalFrame = product.product_type === 'eyeglasses';
  const supportsTryOn = Boolean(product.tryon_supported) || isEyewear;

  const framePrice =
    Number(product.price_cad || 0) + Number(selectedVariant?.price_delta_cad || 0);
  const lensAddonPrice = selectedLensPkg ? Number(selectedLensPkg.addonPriceCad || 0) : 0;
  const totalConfiguredPrice = Number((framePrice + lensAddonPrice).toFixed(2));

  const activeLensPreview = !selectedLensPkg
    ? 'none'
    : selectedLensPkg.isPhotochromic
    ? photochromicDark
      ? 'photochromic-dark'
      : 'photochromic-clear'
    : selectedLensPkg.previewKey;

  const activeLensLabel = !selectedLensPkg
    ? ''
    : selectedLensPkg.isPhotochromic
    ? photochromicDark
      ? 'Photochromic (Outdoor UV)'
      : 'Photochromic (Indoor Clear)'
    : selectedLensPkg.shortName;

  const handleOpenFullRxWizard = () => {
    const params = new URLSearchParams({ frame: product.slug });
    if (selectedVariant?.id) params.set('variant', String(selectedVariant.id));
    if (selectedLensPkg) {
      params.set('vision', selectedLensPkg.lensTypeCode);
      params.set('coatings', selectedLensPkg.coatingCodes.join(','));
    }
    setLensDrawerOpen(false);
    navigate(`/lenses?${params.toString()}`);
  };

  const handleAddFrameOnly = async () => {
    setAddingBusy(true);
    try {
      await addToCart({
        product_id: product.id,
        variant_id: selectedVariant?.id || null,
        item_type: 'product',
        quantity: 1,
        configuration: { purchaseMode: 'frame_only', lensPackage: 'Frame Only (No Lenses)' },
      });
      setLensDrawerOpen(false);
    } catch (err) {
      notify?.(err.message || 'Could not add frame to bag.');
    } finally {
      setAddingBusy(false);
    }
  };

  const handleAddCurrentSelection = async () => {
    if (!selectedLensPkg) {
      return handleAddFrameOnly();
    }
    setAddingBusy(true);
    try {
      let lensTypeId = selectedLensPkg.lensTypeId;
      // Fallback fetch if lenses catalog had not resolved yet
      if (!lensTypeId) {
        const fresh = await apiRequest('/api/catalog/lenses');
        const rebuilt = buildLiveLensPackages(fresh.lensTypes, fresh.lensCoatings);
        const match = rebuilt.find((p) => p.id === selectedLensPkg.id);
        lensTypeId = match?.lensTypeId || null;
      }

      let prescriptionId = savedRx?.id || null;
      let powerSummary = 'Submit Prescription After Checkout';

      if (rxMode === 'zero_power' && selectedLensPkg.supportsZeroPower) {
        prescriptionId = null;
        powerSummary = 'Zero Power (Non-Prescription)';
      } else if (rxMode === 'manual') {
        if (!prescriptionId && manualRx.patient_name?.trim().length >= 2) {
          const rxRes = await apiRequest('/api/prescriptions/manual', {
            method: 'POST',
            body: {
              patient_name: manualRx.patient_name.trim(),
              od_sph: manualRx.od_sph || '0.00',
              od_cyl: manualRx.od_cyl || '0.00',
              od_axis: Number(manualRx.od_cyl || 0) !== 0 ? String(manualRx.od_axis || '') : '',
              od_add: selectedLensPkg.needsAddPower ? manualRx.od_add || '+1.50' : '',
              os_sph: manualRx.os_sph || '0.00',
              os_cyl: manualRx.os_cyl || '0.00',
              os_axis: Number(manualRx.os_cyl || 0) !== 0 ? String(manualRx.os_axis || '') : '',
              os_add: selectedLensPkg.needsAddPower ? manualRx.os_add || '+1.50' : '',
              pd_single: manualRx.pd_single || '63.0',
              prescription_date: manualRx.prescription_date || new Date().toISOString().slice(0, 10),
              notes: `Product page Rx (${selectedLensPkg.name})`,
            },
          });
          prescriptionId = rxRes?.prescription?.id || null;
          if (rxRes?.prescription) setSavedRx(rxRes.prescription);
        }
        powerSummary = `Manual Rx (OD ${manualRx.od_sph} / OS ${manualRx.os_sph} • PD ${manualRx.pd_single}mm)`;
      } else if (rxMode === 'upload' && savedRx?.id) {
        prescriptionId = savedRx.id;
        powerSummary = `Uploaded Rx (${savedRx.original_filename || 'File attached'})`;
      } else {
        try {
          const rxRes = await apiRequest('/api/prescriptions/submit-later', {
            method: 'POST',
            body: {
              notes: `Quick lens package: ${selectedLensPkg.name} (${selectedLensPkg.indexLabel})`,
            },
          });
          prescriptionId = rxRes?.prescription?.id || null;
        } catch {
          // Non-fatal: cart item still records submit_later in configuration_json
        }
      }

      await addToCart({
        product_id: product.id,
        variant_id: selectedVariant?.id || null,
        item_type: 'configured_eyewear',
        quantity: 1,
        lens_type_id: lensTypeId,
        coating_codes: selectedLensPkg.coatingCodes,
        prescription_id: prescriptionId,
        configuration: {
          purchaseMode: 'frame_with_lenses',
          lensPackageId: selectedLensPkg.id,
          lensPackageName: selectedLensPkg.name,
          indexLabel: selectedLensPkg.indexLabel,
          powerRange: selectedLensPkg.powerRange,
          powerMode: powerSummary,
        },
      });
      setLensDrawerOpen(false);
    } catch (err) {
      notify?.(err.message || 'Could not add configured eyewear to bag.');
    } finally {
      setAddingBusy(false);
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: 'EYEFINITY' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'CAD',
      price: Number(product.price_cad).toFixed(2),
    },
  };

  return (
    <>
      <SeoHead
        title={product.name}
        description={product.description}
        canonicalPath={`/product/${product.slug}`}
        jsonLd={jsonLd}
      />

      <section className="section-sm section-white">
        <div className="container">
          <div style={{ marginBottom: 24 }}>
            <Link to="/shop" className="text-link">
              <ArrowLeft size={13} /> Back to Catalogue
            </Link>
          </div>

          <div className="grid-2" style={{ gap: 48, alignItems: 'start' }}>
            {/* Gallery + In-Place Virtual Try-On Stage (Live Frame Finish + Live Lens Variety Preview!) */}
            <InlineProductTryOn
              key={product.id}
              ref={tryOnRef}
              product={product}
              selectedVariant={selectedVariant}
              onSelectVariant={setSelectedVariant}
              activeImage={activeImage}
              onSelectImage={setActiveImage}
              supportsTryOn={supportsTryOn}
              lensPreview={activeLensPreview}
              lensLabel={activeLensLabel}
              isPhotochromic={Boolean(selectedLensPkg?.isPhotochromic)}
              photochromicDark={photochromicDark}
              onTogglePhotochromic={() => setPhotochromicDark((v) => !v)}
            />

            {/* Product Specs & Actions */}
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {product.badge && <span className="badge badge-teal">{product.badge}</span>}
                {product.shape_name && <span className="badge">{product.shape_name} Shape</span>}
                {product.is_placeholder ? <span className="badge">Placeholder Catalog Item</span> : null}
              </div>

              <h1 className="h-section" style={{ marginTop: 4, marginBottom: 6 }}>
                {product.name}
              </h1>
              <div className="mono-spec" style={{ marginBottom: 14 }}>
                {product.subtitle} • SKU: {product.sku}
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                <span style={{ fontSize: 26, fontWeight: 600 }}>
                  {formatCAD(totalConfiguredPrice)}
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 400, color: 'var(--ink-muted)' }}>
                  {selectedLensPkg
                    ? `Frame ${formatCAD(framePrice)} + ${selectedLensPkg.shortName} ${formatCAD(lensAddonPrice)}`
                    : '(Frame Only • CAD)'}
                </span>
              </div>

              <p style={{ color: 'var(--ink-body)', marginBottom: 20 }}>{product.description}</p>

              {/* Color Swatches */}
              {product.variants?.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
                    Finish: {selectedVariant?.color_name}
                  </div>
                  <div className="swatches">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className={`swatch-dot ${selectedVariant?.id === v.id ? 'active' : ''}`}
                        style={{ backgroundColor: v.color_hex, width: 24, height: 24 }}
                        onClick={() => setSelectedVariant(v)}
                        title={v.color_name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* LENSKART-STYLE LIVE LENS VARIETY PICKER (Frame Only + 5 Optical Lens Varieties) */}
              {isOpticalFrame && (
                <div
                  className="card-box"
                  style={{
                    background: 'var(--bg-ivory)',
                    padding: '15px 16px',
                    marginBottom: 18,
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Glasses size={15} color="var(--accent)" />
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: 'var(--ink)',
                        }}
                      >
                        Try &amp; Choose Lens Variety
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLensDrawerOpen(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--accent)',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <SlidersHorizontal size={12} /> Compare All 5 Specs
                    </button>
                  </div>

                  {/* Compact 2-Column Grid: Frame Only + 5 Lens Varieties */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 8,
                    }}
                  >
                    {/* Tile 0: Frame Only */}
                    <button
                      type="button"
                      onClick={() => setSelectedPackageId('frame-only')}
                      style={{
                        textAlign: 'left',
                        padding: '10px 11px',
                        borderRadius: 6,
                        border:
                          selectedPackageId === 'frame-only'
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border)',
                        background: selectedPackageId === 'frame-only' ? '#ffffff' : '#fafaf8',
                        boxShadow:
                          selectedPackageId === 'frame-only'
                            ? '0 4px 12px rgba(14, 77, 69, 0.12)'
                            : 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>
                          Frame Only
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)' }}>
                          +C$ 0
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                        No lenses • Demo clear
                      </div>
                    </button>

                    {/* Tiles 1–5: 5 Curated Optical Lens Varieties */}
                    {lensPackages.map((pkg) => {
                      const isActive = selectedPackageId === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPackageId(pkg.id)}
                          style={{
                            textAlign: 'left',
                            padding: '10px 11px',
                            borderRadius: 6,
                            border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
                            background: isActive ? '#ffffff' : '#fafaf8',
                            boxShadow: isActive ? '0 4px 12px rgba(14, 77, 69, 0.12)' : 'none',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: isActive ? 'var(--accent)' : 'var(--ink)',
                                minWidth: 0,
                              }}
                            >
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background: pkg.previewChipColor,
                                  flexShrink: 0,
                                }}
                              />
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {pkg.shortName}
                              </span>
                            </span>
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', flexShrink: 0 }}>
                              +C$ {Math.round(pkg.addonPriceCad)}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 10.5,
                              color: 'var(--ink-muted)',
                              marginTop: 2,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {pkg.indexLabel} • {pkg.powerRange}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Lens Quick Summary + Photochromic Indoor/Outdoor Preview Toggle */}
                  {selectedLensPkg ? (
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ fontSize: 12, color: 'var(--ink-body)', flex: 1, minWidth: 180 }}>
                        <strong style={{ color: 'var(--ink)' }}>{selectedLensPkg.name}:</strong>{' '}
                        {selectedLensPkg.tagline}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {selectedLensPkg.isPhotochromic && (
                          <button
                            type="button"
                            onClick={() => setPhotochromicDark((v) => !v)}
                            className="btn btn-outline btn-sm"
                            style={{ padding: '4px 9px', fontSize: 11 }}
                          >
                            <Sun size={12} /> {photochromicDark ? 'Switch to Indoor' : 'Switch to Sun UV'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRxMode('manual');
                            setLensDrawerOpen(true);
                          }}
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 9px', fontSize: 11 }}
                        >
                          <FileText size={12} /> Enter Rx Points
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: 11.5,
                        color: 'var(--ink-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Sparkles size={12} color="var(--accent)" />
                      Tap any lens above to preview it live on the frame &amp; on your face in Virtual Try-On.
                    </div>
                  )}
                </div>
              )}

              {/* Primary CTAs — Opens In-Page Lens & Rx Drawer + Dynamic Button Label (Frame Only vs Frame + Lens) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 26 }}>
                {isOpticalFrame ? (
                  <>
                    {/* Button 1: Opens On-Page Lens & Prescription Selector Drawer (Never leaves this page!) */}
                    <button
                      type="button"
                      className="btn btn-primary btn-full"
                      onClick={() => setLensDrawerOpen(true)}
                    >
                      {selectedLensPkg
                        ? `Change Lens & Prescription (${selectedLensPkg.shortName}) →`
                        : 'Select Lenses & Prescription →'}
                    </button>

                    {/* Button 2: Dynamically changes from "Add Frame Only" -> "Add to Bag (Frame + Lens)" when a lens is selected! */}
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={selectedLensPkg ? 'btn btn-accent' : 'btn btn-outline'}
                        style={{ flex: 1.25 }}
                        disabled={addingBusy}
                        onClick={handleAddCurrentSelection}
                      >
                        <ShoppingBag size={15} />
                        {addingBusy
                          ? 'Adding...'
                          : selectedLensPkg
                          ? `Add Frame + ${selectedLensPkg.shortName} — ${formatCAD(totalConfiguredPrice)}`
                          : `Add Frame Only — ${formatCAD(framePrice)}`}
                      </button>

                      {supportsTryOn ? (
                        <button
                          type="button"
                          onClick={() => tryOnRef.current?.startCameraInline()}
                          className={selectedLensPkg ? 'btn btn-outline' : 'btn btn-accent'}
                          style={{ flex: 1 }}
                        >
                          <Camera size={15} /> Live Virtual Try-On
                        </button>
                      ) : null}

                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label="Toggle wishlist"
                      >
                        <Heart
                          size={16}
                          fill={isWished ? '#b42318' : 'none'}
                          color={isWished ? '#b42318' : 'currentColor'}
                        />
                      </button>
                    </div>

                    {selectedLensPkg && (
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--ink-muted)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          Configured with <strong style={{ color: 'var(--accent)' }}>{selectedLensPkg.name}</strong>
                          {savedRx?.od_sph ? ` (OD ${savedRx.od_sph} / OS ${savedRx.os_sph})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedPackageId('frame-only')}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            fontSize: 12,
                            color: 'var(--ink)',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                          }}
                        >
                          Switch back to Frame Only ({formatCAD(framePrice)})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {isEyewear && (
                      <button
                        type="button"
                        className="btn btn-primary btn-full"
                        onClick={handleOpenFullRxWizard}
                      >
                        Select Lenses &amp; Prescription &rarr;
                      </button>
                    )}

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={isEyewear ? 'btn btn-outline' : 'btn btn-primary'}
                        style={{ flex: 1 }}
                        disabled={addingBusy}
                        onClick={handleAddFrameOnly}
                      >
                        <ShoppingBag size={15} /> {isEyewear ? 'Add Frame Only' : 'Add to Bag'}
                      </button>

                      {supportsTryOn ? (
                        <button
                          type="button"
                          onClick={() => tryOnRef.current?.startCameraInline()}
                          className="btn btn-accent"
                          style={{ flex: 1 }}
                        >
                          <Camera size={15} /> Live Virtual Try-On
                        </button>
                      ) : null}

                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label="Toggle wishlist"
                      >
                        <Heart
                          size={16}
                          fill={isWished ? '#b42318' : 'none'}
                          color={isWished ? '#b42318' : 'currentColor'}
                        />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Measurements Table */}
              <div className="card-box" style={{ background: 'var(--bg-ivory)', marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="eyebrow">
                    <Ruler size={13} /> PRECISION MEASUREMENTS
                  </span>
                  <Link to="/frame-size-guide" style={{ fontSize: 11.5, textDecoration: 'underline' }}>
                    Sizing Guide
                  </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, fontSize: 13 }}>
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>STAMP CODE</span>
                    <strong>{product.measurement_code || 'Standard'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>FIT PROFILE</span>
                    <strong>{product.fit_category || 'Medium'}</strong>
                  </div>
                  {product.frame_width_mm && (
                    <div>
                      <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>TOTAL FRAME WIDTH</span>
                      <strong>{product.frame_width_mm} mm</strong>
                    </div>
                  )}
                  {product.bridge_width_mm && (
                    <div>
                      <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>BRIDGE DISTANCE</span>
                      <strong>{product.bridge_width_mm} mm</strong>
                    </div>
                  )}
                  {product.temple_length_mm && (
                    <div>
                      <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>TEMPLE LENGTH</span>
                      <strong>{product.temple_length_mm} mm</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>MATERIAL</span>
                    <strong>{product.material}</strong>
                  </div>
                </div>
              </div>

              {/* Guarantees */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--ink-body)' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <ShieldCheck size={16} color="var(--accent)" />
                  Anti-reflective, scratch-resistant &amp; UV400 standard on prescription orders.
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={16} color="var(--accent)" />
                  Canadian prescription verification &amp; 30-day fit support.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lenskart-Style Slide-Over Lens Comparison & Prescription Points Drawer */}
      <LensSelectorDrawer
        open={lensDrawerOpen}
        onClose={() => setLensDrawerOpen(false)}
        product={product}
        selectedVariant={selectedVariant}
        lensPackages={lensPackages}
        selectedPackageId={selectedPackageId}
        onSelectPackageId={setSelectedPackageId}
        rxMode={rxMode}
        onChangeRxMode={setRxMode}
        manualRx={manualRx}
        onChangeManualRx={setManualRx}
        savedRx={savedRx}
        onSavedRx={setSavedRx}
        photochromicDark={photochromicDark}
        onTogglePhotochromic={() => setPhotochromicDark((v) => !v)}
        activeLensPreview={activeLensPreview}
        onAddConfigured={handleAddCurrentSelection}
        addingBusy={addingBusy}
      />

      {related.length > 0 && (
        <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">SIMILAR SILHOUETTES</span>
                <h2 className="h-section">You May Also Consider</h2>
              </div>
            </div>
            <div className="grid-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
