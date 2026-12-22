import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Camera, CheckCircle2, Heart, Ruler, ShieldCheck, ShoppingBag } from 'lucide-react';
import { apiRequest, formatCAD, getCachedApiResponse } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import InlineProductTryOn from '../components/InlineProductTryOn';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const variantIdParam = Number(searchParams.get('variant'));
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist } = useApp();

  const initialCached = getCachedApiResponse(`/api/catalog/products/${slug}`);
  const initialProduct = initialCached?.product || null;
  const initialVariant =
    initialProduct?.variants?.find((v) => v.id === variantIdParam) ||
    initialProduct?.variants?.[0] ||
    null;

  const [product, setProduct] = useState(initialProduct);
  const [related, setRelated] = useState(initialCached?.related || []);
  const [activeImage, setActiveImage] = useState(initialProduct?.primary_image || '');
  const [selectedVariant, setSelectedVariant] = useState(initialVariant);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const tryOnRef = useRef(null);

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
  const supportsTryOn = Boolean(product.tryon_supported) || isEyewear;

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
            {/* Gallery + In-Place Virtual Try-On Stage */}
            <InlineProductTryOn
              key={product.id}
              ref={tryOnRef}
              product={product}
              selectedVariant={selectedVariant}
              onSelectVariant={setSelectedVariant}
              activeImage={activeImage}
              onSelectImage={setActiveImage}
              supportsTryOn={supportsTryOn}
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

              <div style={{ fontSize: 26, fontWeight: 600, marginBottom: 18 }}>
                {formatCAD(product.price_cad)}{' '}
                <span style={{ fontSize: 12.5, fontWeight: 400, color: 'var(--ink-muted)' }}>
                  (Frame estimate • CAD)
                </span>
              </div>

              <p style={{ color: 'var(--ink-body)', marginBottom: 22 }}>{product.description}</p>

              {/* Color Swatches */}
              {product.variants?.length > 0 && (
                <div style={{ marginBottom: 22 }}>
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

              {/* Primary CTAs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 26 }}>
                {isEyewear && (
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    onClick={() =>
                      navigate(
                        `/lenses?frame=${product.slug}${
                          selectedVariant ? `&variant=${selectedVariant.id}` : ''
                        }`
                      )
                    }
                  >
                    Select Lenses &amp; Prescription &rarr;
                  </button>
                )}

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={isEyewear ? 'btn btn-outline' : 'btn btn-primary'}
                    style={{ flex: 1 }}
                    onClick={() =>
                      addToCart({
                        product_id: product.id,
                        variant_id: selectedVariant?.id || null,
                        item_type: 'product',
                        quantity: 1,
                      })
                    }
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
