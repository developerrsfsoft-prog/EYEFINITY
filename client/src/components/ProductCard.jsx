import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Eye, Heart, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCAD } from '../api/client';
import VariantFrameImage from './VariantFrameImage';

export default function ProductCard({ product, dark = false }) {
  const { wishlist, toggleWishlist, setQuickViewProduct, addToCart } = useApp();
  const [activeVariant, setActiveVariant] = useState(product.variants?.[0] || null);
  const isWished = wishlist.productIds.includes(product.id);
  const isEyewear = product.product_type === 'eyeglasses' || product.product_type === 'sunglasses';

  const variantQuery = activeVariant ? `?variant=${activeVariant.id}` : '';
  const tryonQuery = activeVariant
    ? `?frame=${product.slug}&variant=${activeVariant.id}`
    : `?frame=${product.slug}`;
  const lensQuery = activeVariant
    ? `?frame=${product.slug}&variant=${activeVariant.id}`
    : `?frame=${product.slug}`;

  return (
    <article
      className="product-card"
      style={
        dark
          ? {
              background: 'var(--bg-dark-elevated)',
              borderColor: 'var(--bg-dark-border)',
              color: '#fff',
            }
          : undefined
      }
    >
      <div
        className="product-card-media"
        style={{ background: '#ffffff' }}
      >
        <Link
          to={`/product/${product.slug}${variantQuery}`}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <VariantFrameImage
            src={product.primary_image}
            variant={activeVariant}
            alt={`${product.name}${activeVariant ? ` in ${activeVariant.color_name}` : ''}`}
          />
        </Link>
        <div className="product-card-top">
          {product.badge ? (
            <span className={dark ? 'badge badge-dark' : 'badge'}>{product.badge}</span>
          ) : (
            <span />
          )}
          <button
            type="button"
            className={`wishlist-fab ${isWished ? 'active' : ''}`}
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          >
            <Heart size={15} fill={isWished ? '#b42318' : 'none'} />
          </button>
        </div>
      </div>

      <div className="product-card-body">
        <div className="swatch-row">
          <div className="swatches">
            {(product.variants || []).map((v) => (
              <button
                key={v.id}
                type="button"
                className={`swatch-dot ${activeVariant?.id === v.id ? 'active' : ''}`}
                style={{ backgroundColor: v.color_hex }}
                onClick={() => setActiveVariant(v)}
                title={v.color_name}
                aria-label={`Select color ${v.color_name}`}
              />
            ))}
          </div>
          {product.measurement_code && (
            <span className="mono-spec" style={dark ? { color: 'rgba(255,255,255,0.62)' } : undefined}>
              {product.measurement_code}
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug}${variantQuery}`}>
          <h3 className="h-card" style={{ fontSize: '1.35rem', color: dark ? '#fff' : 'var(--ink)' }}>
            {product.name}
          </h3>
        </Link>

        <div
          className="mono-spec"
          style={{
            fontSize: 11,
            color: dark ? 'rgba(255,255,255,0.62)' : 'var(--ink-muted)',
            marginTop: -2,
          }}
        >
          ID: <strong style={{ color: dark ? '#5eead4' : 'var(--accent)' }}>{product.product_code || product.id}</strong>
          {product.model_no || product.sku ? ` • ${product.model_no || product.sku}` : ''}
        </div>

        <p
          style={{
            margin: 0,
            fontSize: 12.5,
            color: dark ? 'rgba(255,255,255,0.68)' : 'var(--ink-muted)',
          }}
        >
          {activeVariant ? `${activeVariant.color_name} • ` : ''}
          {product.subtitle || product.material}
        </p>

        <div
          className="product-card-footer"
          style={dark ? { borderTopColor: 'var(--bg-dark-border)' } : undefined}
        >
          <span className="price-tag" style={dark ? { color: '#fff' } : undefined}>
            {formatCAD(Number(product.price_cad) + Number(activeVariant?.price_delta_cad || 0))}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="icon-btn"
              style={{
                height: 32,
                minWidth: 32,
                padding: 0,
                color: dark ? '#fff' : 'var(--ink)',
              }}
              onClick={() => setQuickViewProduct({ ...product, initialVariantId: activeVariant?.id })}
              title="Quick View"
              aria-label={`Quick view ${product.name}`}
            >
              <Eye size={15} />
            </button>
            <button
              type="button"
              className={dark ? 'btn btn-white btn-sm' : 'btn btn-primary btn-sm'}
              style={{ padding: '4px 10px', minHeight: 32, fontSize: 10 }}
              onClick={() =>
                addToCart({
                  product_id: product.id,
                  variant_id: activeVariant?.id || null,
                  item_type: 'product',
                  quantity: 1,
                })
              }
              title={`Add ${product.name} to bag`}
              aria-label={`Add ${product.name} to bag`}
            >
              <ShoppingBag size={12} /> Add
            </button>
            {product.tryon_supported ? (
              <Link
                to={`/virtual-try-on${tryonQuery}`}
                className={dark ? 'btn btn-dark-outline btn-sm' : 'btn btn-outline btn-sm'}
                style={{ padding: '4px 9px', minHeight: 32, fontSize: 10 }}
                aria-label={`Try on ${product.name} virtually`}
              >
                <Camera size={12} /> Try On
              </Link>
            ) : null}
          </div>
        </div>
        {isEyewear && (
          <Link
            to={`/lenses${lensQuery}`}
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: dark ? '#5eead4' : 'var(--accent)',
              marginTop: 2,
            }}
          >
            Configure with Prescription Lenses &rarr;
          </Link>
        )}
      </div>
    </article>
  );
}
