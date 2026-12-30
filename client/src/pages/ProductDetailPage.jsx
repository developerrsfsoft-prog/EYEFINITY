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
  X,
} from 'lucide-react';
import { apiRequest, formatCAD, getCachedApiResponse } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import InlineProductTryOn from '../components/InlineProductTryOn';
import LensSelectorDrawer from '../components/LensSelectorDrawer';
import { buildLiveLensPackages, FRAME_SIZE_SPECS } from '../utils/lensPackages';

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
  const [selectedSize, setSelectedSize] = useState(
    initialProduct?.default_size || initialProduct?.fit_category || 'Medium'
  );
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
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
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
      const cachedSizes = cached.product.available_sizes || ['Small', 'Medium', 'Large'];
      const cachedDef = cached.product.default_size || cached.product.fit_category || 'Medium';
      setSelectedSize(cachedSizes.includes(cachedDef) ? cachedDef : cachedSizes[0] || 'Medium');
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    setError('');
    apiRequest(endpoint, { bypassCache: true })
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
        const prodSizes = res.product.available_sizes || ['Small', 'Medium', 'Large'];
        const prodDef = res.product.default_size || res.product.fit_category || 'Medium';
        setSelectedSize(prodSizes.includes(prodDef) ? prodDef : prodSizes[0] || 'Medium');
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
        configuration: {
          purchaseMode: 'frame_only',
          lensPackage: 'Frame Only (No Lenses)',
          frameSize: selectedSize,
        },
      });
      setLensDrawerOpen(false);
    } catch (err) {
      notify?.(err.message || 'Could not add frame to bag.');
    } finally {
      setAddingBusy(false);
    }
  };

  const handleAddCurrentSelection = async ({
    overrideRxMode = null,
    overrideSavedRx = null,
    overrideManualRx = null,
  } = {}) => {
    if (!selectedLensPkg) {
      return handleAddFrameOnly();
    }
    setAddingBusy(true);
    try {
      const effRxMode = overrideRxMode || rxMode;
      const effSavedRx = overrideSavedRx || savedRx;
      const effManualRx = overrideManualRx || manualRx;

      let lensTypeId = selectedLensPkg.lensTypeId;
      // Fallback fetch if lenses catalog had not resolved yet
      if (!lensTypeId) {
        const fresh = await apiRequest('/api/catalog/lenses');
        const rebuilt = buildLiveLensPackages(fresh.lensTypes, fresh.lensCoatings);
        const match = rebuilt.find((p) => p.id === selectedLensPkg.id);
        lensTypeId = match?.lensTypeId || null;
      }

      let prescriptionId = effSavedRx?.id || null;
      let powerSummary = 'Submit Prescription After Checkout';

      if (effRxMode === 'zero_power' && selectedLensPkg.supportsZeroPower) {
        prescriptionId = null;
        powerSummary = 'Zero Power (Non-Prescription)';
      } else if (effRxMode === 'manual') {
        if (!prescriptionId && effManualRx.patient_name?.trim().length >= 2) {
          const rxRes = await apiRequest('/api/prescriptions/manual', {
            method: 'POST',
            body: {
              patient_name: effManualRx.patient_name.trim(),
              od_sph: effManualRx.od_sph || '0.00',
              od_cyl: effManualRx.od_cyl || '0.00',
              od_axis: Number(effManualRx.od_cyl || 0) !== 0 ? String(effManualRx.od_axis || '') : '',
              od_add: selectedLensPkg.needsAddPower ? effManualRx.od_add || '+1.50' : '',
              os_sph: effManualRx.os_sph || '0.00',
              os_cyl: effManualRx.os_cyl || '0.00',
              os_axis: Number(effManualRx.os_cyl || 0) !== 0 ? String(effManualRx.os_axis || '') : '',
              os_add: selectedLensPkg.needsAddPower ? effManualRx.os_add || '+1.50' : '',
              pd_single: effManualRx.pd_single || '63.0',
              prescription_date: effManualRx.prescription_date || new Date().toISOString().slice(0, 10),
              notes: `Product page Rx (${selectedLensPkg.name})`,
            },
          });
          prescriptionId = rxRes?.prescription?.id || null;
          if (rxRes?.prescription) setSavedRx(rxRes.prescription);
        }
        powerSummary = `Manual Rx (OD ${effManualRx.od_sph} / OS ${effManualRx.os_sph} • PD ${effManualRx.pd_single}mm)`;
      } else if (effRxMode === 'upload' && effSavedRx?.id) {
        prescriptionId = effSavedRx.id;
        powerSummary = `Uploaded Rx (${effSavedRx.original_filename || 'File attached'})`;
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
          frameSize: selectedSize,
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
    mpn: product.model_no || product.sku,
    productID: String(product.product_code || product.id),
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

      <section className="section-sm section-white" style={{ paddingTop: 18 }}>
        <div className="container">
          <div style={{ marginBottom: 12 }}>
            <Link to="/shop" className="text-link">
              <ArrowLeft size={13} /> Back to Catalogue
            </Link>
          </div>

          <div className="grid-2" style={{ gap: 36, alignItems: 'start' }}>
            {/* Sticky Gallery + In-Place Virtual Try-On Stage so frame stays visible with zero scroll-back */}
            <div style={{ position: 'sticky', top: 84 }}>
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
            </div>

            {/* Product Specs & Actions — Single-Screen Above-the-Fold Flow (Zero Scroll Needed!) */}
            {(() => {
              const enabledSizes =
                Array.isArray(product.available_sizes) && product.available_sizes.length > 0
                  ? product.available_sizes
                  : ['Small', 'Medium', 'Large'];
              const visibleSizeSpecs = FRAME_SIZE_SPECS.filter((s) => enabledSizes.includes(s.key));
              const recommendedSize = product.default_size || product.fit_category || 'Medium';

              return (
                <div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    {product.price_tier && (
                      <span className="badge badge-teal">{product.price_tier.toUpperCase()} TIER</span>
                    )}
                    {product.gender_group === 'unisex' && (
                      <span className="badge">MEN &amp; WOMEN (UNISEX)</span>
                    )}
                    {product.shape_name && <span className="badge">{product.shape_name} Shape</span>}
                  </div>

                  <h1
                    className="h-section"
                    style={{ marginTop: 2, marginBottom: 4, fontSize: 'clamp(1.65rem, 2.5vw, 2.25rem)', lineHeight: 1.15 }}
                  >
                    {product.name}
                  </h1>
                  <div
                    className="mono-spec"
                    style={{ marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: '3px 9px', alignItems: 'center', fontSize: 12 }}
                  >
                    <span style={{ color: 'var(--ink)', fontWeight: 700 }}>
                      Product ID: {product.product_code || product.id}
                    </span>
                    <span>•</span>
                    <span>Model No: {product.model_no || product.sku}</span>
                    {product.measurement_code && (
                      <>
                        <span>•</span>
                        <span>{product.measurement_code}</span>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span style={{ fontSize: 24, fontWeight: 700 }}>
                      {formatCAD(totalConfiguredPrice)}
                    </span>
                    <span style={{ fontSize: 12.5, fontWeight: 400, color: 'var(--ink-muted)' }}>
                      {selectedLensPkg
                        ? `Frame ${formatCAD(framePrice)} + ${selectedLensPkg.name} (${lensAddonPrice === 0 ? 'Free' : formatCAD(lensAddonPrice)})`
                        : '(Frame Only • CAD)'}
                    </span>
                  </div>

                  <div
                    style={{
                      padding: '7px 10px',
                      borderRadius: 6,
                      background: '#f5f8f7',
                      border: '1px solid #d5e6e2',
                      fontSize: 11.5,
                      color: '#0e4d45',
                      marginBottom: 14,
                      lineHeight: 1.4,
                    }}
                  >
                    <strong>Offer:</strong> 10% off first order •{' '}
                    {product.price_tier === 'Luxury'
                      ? 'Add a Standard/Premium frame at 60% Off'
                      : product.price_tier === 'Premium'
                      ? 'Add a Standard/Premium frame at 40% Off'
                      : product.price_tier === 'Kids'
                      ? 'All Kids frames C$ 129 CAD'
                      : 'Add up to 2 extra Standard frames at 30% Off'}
                  </div>

                  {/* Color Swatches + Quick Frame Size Selector Side-by-Side (Fits Above the Fold!) */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: 14,
                      alignItems: 'start',
                      padding: '12px 14px',
                      background: 'var(--bg-ivory)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    {product.variants?.length > 0 && (
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', marginBottom: 8 }}>
                          Finish: <span style={{ color: 'var(--accent)' }}>{selectedVariant?.color_name}</span>
                        </div>
                        <div className="swatches">
                          {product.variants.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className={`swatch-dot ${selectedVariant?.id === v.id ? 'active' : ''}`}
                              style={{ backgroundColor: v.color_hex, width: 26, height: 26 }}
                              onClick={() => setSelectedVariant(v)}
                              title={v.color_name}
                              aria-label={`Select color ${v.color_name}`}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase' }}>
                          Frame Size: <span style={{ color: 'var(--accent)' }}>{selectedSize}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSizeGuideOpen(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: '#ffffff',
                            border: '1px solid var(--border-strong)',
                            borderRadius: 999,
                            padding: '2px 9px',
                            fontSize: 11,
                            fontWeight: 600,
                            color: 'var(--ink)',
                            cursor: 'pointer',
                          }}
                        >
                          <Ruler size={11} color="var(--accent)" />
                          Size Guide
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {visibleSizeSpecs.map((spec) => {
                          const isPicked = selectedSize === spec.key;
                          const isPrimary = recommendedSize === spec.key;
                          return (
                            <button
                              key={spec.key}
                              type="button"
                              onClick={() => setSelectedSize(spec.key)}
                              style={{
                                padding: '5px 11px',
                                borderRadius: 6,
                                border: `1.5px solid ${isPicked ? 'var(--ink)' : 'var(--border)'}`,
                                background: isPicked ? 'var(--ink)' : '#ffffff',
                                color: isPicked ? '#ffffff' : 'var(--ink)',
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                              title={`${spec.label} (${spec.range})${isPrimary ? ' — Product Fit' : ''}`}
                            >
                              <span>{spec.label}</span>
                              {isPrimary && (
                                <span
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    background: isPicked ? '#5eead4' : 'var(--accent)',
                                  }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Compact Applied Lens Banner (shown cleanly only after choosing a lens in the 3-step drawer) */}
                  {isOpticalFrame && selectedLensPkg && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: '#f3faf8',
                        border: '1.5px solid var(--accent)',
                        marginBottom: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <Glasses size={15} color="var(--accent)" />
                          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>
                            {selectedLensPkg.name} ({lensAddonPrice === 0 ? 'Free' : `+${formatCAD(lensAddonPrice)}`})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedPackageId('frame-only')}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            fontSize: 11.5,
                            fontWeight: 600,
                            color: 'var(--ink-muted)',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                          }}
                        >
                          Remove Lenses (Frame Only)
                        </button>
                      </div>

                      <div style={{ fontSize: 11.5, color: 'var(--ink-body)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <span>
                          {selectedLensPkg.indexLabel}
                          {rxMode === 'zero_power'
                            ? ' • Zero Power (0.00)'
                            : savedRx?.od_sph
                            ? ` • Power: OD ${savedRx.od_sph} / OS ${savedRx.os_sph} (PD ${savedRx.pd_single || manualRx.pd_single}mm)`
                            : savedRx?.original_filename
                            ? ` • Rx Uploaded (${savedRx.original_filename})`
                            : ' • Power: Submit After Checkout'}
                        </span>
                        {selectedLensPkg.isPhotochromic && (
                          <button
                            type="button"
                            onClick={() => setPhotochromicDark((v) => !v)}
                            className="btn btn-outline btn-sm"
                            style={{ padding: '3px 9px', fontSize: 11 }}
                          >
                            <Sun size={11} /> {photochromicDark ? 'Preview Indoor Clear' : 'Preview Outdoor UV'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Primary CTAs — Immediately Accessible Above the Fold on One Screen! */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 16 }}>
                    {isOpticalFrame ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-full"
                          onClick={() => setLensDrawerOpen(true)}
                        >
                          {selectedLensPkg
                            ? `Change Lenses & Eye Power (${selectedLensPkg.shortName}) →`
                            : 'Select Lenses & Prescription →'}
                        </button>

                        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={selectedLensPkg ? 'btn btn-accent' : 'btn btn-outline'}
                            style={{ flex: 1.25 }}
                            disabled={addingBusy}
                            onClick={() => handleAddCurrentSelection()}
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

                        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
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

                  <p style={{ color: 'var(--ink-body)', fontSize: 13.5, marginBottom: 16 }}>{product.description}</p>

                  {/* Size Guide Popup Modal (Opens when clicking "Size Guide" button) */}
                  {sizeGuideOpen && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label="Frame Size Guide"
                      className="overlay-backdrop"
                      style={{ zIndex: 1200, padding: 16 }}
                      onClick={() => setSizeGuideOpen(false)}
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          width: '100%',
                          maxWidth: 520,
                          background: '#0d0f12',
                          color: '#ffffff',
                          borderRadius: 12,
                          padding: '20px 22px 22px',
                          border: '1px solid #2b3038',
                          boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 12,
                            marginBottom: 14,
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                letterSpacing: '0.14em',
                                textTransform: 'uppercase',
                                color: '#5eead4',
                                marginBottom: 4,
                              }}
                            >
                              EYEFINITY SIZE GUIDE
                            </div>
                            <div style={{ fontSize: 13, color: '#d1d5db' }}>
                              Find the measurements printed inside the arm of your frames
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSizeGuideOpen(false)}
                            aria-label="Close Size Guide"
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: '50%',
                              border: '1px solid rgba(255,255,255,0.2)',
                              background: 'rgba(255,255,255,0.08)',
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <X size={16} />
                          </button>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr auto',
                            paddingBottom: 8,
                            borderBottom: '1px solid rgba(255,255,255,0.14)',
                            fontSize: 10.5,
                            letterSpacing: '0.14em',
                            textTransform: 'uppercase',
                            color: '#9ca3af',
                            fontWeight: 600,
                          }}
                        >
                          <span>FRAME SIZE</span>
                          <span>EYEGLASSES</span>
                          <span style={{ textAlign: 'right' }}>FIT</span>
                        </div>

                        <div role="radiogroup" aria-label="Select Frame Size">
                          {visibleSizeSpecs.map((spec) => {
                            const isPicked = selectedSize === spec.key;
                            const isPrimary = recommendedSize === spec.key;
                            return (
                              <button
                                key={spec.key}
                                type="button"
                                role="radio"
                                aria-checked={isPicked}
                                onClick={() => {
                                  setSelectedSize(spec.key);
                                  setSizeGuideOpen(false);
                                }}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '1fr 1fr auto',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: '12px 10px',
                                  margin: '0 -10px',
                                  width: 'calc(100% + 20px)',
                                  background: isPicked ? 'rgba(94, 234, 212, 0.14)' : 'transparent',
                                  border: 'none',
                                  borderBottom: '1px solid rgba(255,255,255,0.1)',
                                  borderRadius: isPicked ? 6 : 0,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  color: '#ffffff',
                                  transition: 'background 0.15s ease',
                                }}
                              >
                                <span
                                  style={{
                                    fontFamily: 'var(--font-serif)',
                                    fontSize: 22,
                                    fontWeight: 700,
                                    letterSpacing: '-0.01em',
                                    color: isPicked ? '#5eead4' : '#ffffff',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 8,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 15,
                                      height: 15,
                                      borderRadius: '50%',
                                      border: `2px solid ${isPicked ? '#5eead4' : '#6b7280'}`,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {isPicked && (
                                      <span
                                        style={{
                                          width: 7,
                                          height: 7,
                                          borderRadius: '50%',
                                          background: '#5eead4',
                                        }}
                                      />
                                    )}
                                  </span>
                                  {spec.label}
                                </span>
                                <span style={{ fontSize: 14, color: isPicked ? '#ffffff' : '#e5e7eb', fontWeight: 500 }}>
                                  {spec.range}
                                </span>
                                <span style={{ textAlign: 'right' }}>
                                  {isPrimary ? (
                                    <span
                                      style={{
                                        fontSize: 10,
                                        fontWeight: 700,
                                        letterSpacing: '0.07em',
                                        textTransform: 'uppercase',
                                        padding: '3px 8px',
                                        borderRadius: 999,
                                        background: 'rgba(94, 234, 212, 0.18)',
                                        color: '#5eead4',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      Product Fit
                                    </span>
                                  ) : isPicked ? (
                                    <span style={{ fontSize: 10.5, color: '#5eead4', fontWeight: 600 }}>Selected</span>
                                  ) : (
                                    <span style={{ fontSize: 10.5, color: '#9ca3af' }}>Select</span>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                            fontSize: 11.5,
                            color: '#9ca3af',
                            marginTop: 12,
                          }}
                        >
                          <span>
                            Category: <strong style={{ color: '#e5e7eb' }}>{product.price_tier || 'Standard'}</strong> • Recommended:{' '}
                            <strong style={{ color: '#e5e7eb' }}>{recommendedSize}</strong> ({product.measurement_code || 'Standard Fit'})
                          </span>
                          <button
                            type="button"
                            onClick={() => setSizeGuideOpen(false)}
                            style={{
                              background: 'rgba(255,255,255,0.1)',
                              border: '1px solid rgba(255,255,255,0.2)',
                              color: '#ffffff',
                              borderRadius: 6,
                              padding: '5px 12px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

              {/* Product Details & Measurements Table (Product ID + Model No + Frame Specs) */}
              <div className="card-box" style={{ background: 'var(--bg-ivory)', marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="eyebrow">
                    <Ruler size={13} /> PRODUCT DETAILS &amp; MEASUREMENTS
                  </span>
                  <Link to="/frame-size-guide" style={{ fontSize: 11.5, textDecoration: 'underline' }}>
                    Sizing Guide
                  </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, fontSize: 13 }}>
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>PRODUCT ID</span>
                    <strong style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                      {product.product_code || product.id}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>MODEL NO.</span>
                    <strong style={{ fontFamily: 'var(--font-mono)' }}>
                      {product.model_no || product.sku}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>FRAME SIZE</span>
                    <strong>{product.fit_category || 'Medium'}</strong>
                  </div>
                  {product.frame_width_mm && (
                    <div>
                      <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>FRAME WIDTH</span>
                      <strong>{product.frame_width_mm} mm</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: 11 }}>STAMP CODE</span>
                    <strong>{product.measurement_code || 'Standard'}</strong>
                  </div>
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
              );
            })()}
          </div>
        </div>
      </section>

      {/* 3-Step Lens & Eye Power Slide-Over Drawer: 1. Power Type -> 2. Lenses -> 3. Add Power */}
      <LensSelectorDrawer
        open={lensDrawerOpen}
        onClose={() => setLensDrawerOpen(false)}
        product={product}
        selectedVariant={selectedVariant}
        selectedSize={selectedSize}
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
        onAddFrameOnly={handleAddFrameOnly}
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
