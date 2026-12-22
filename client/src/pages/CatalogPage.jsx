import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import { FrameShapeIcon } from '../components/ShapeIcons';

export default function CatalogPage({ presetType = '', pageTitle = 'Shop All Eyewear', eyebrow = 'EYEFINITY CATALOGUE' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const shape = searchParams.get('shape') || '';
  const category = searchParams.get('category') || '';
  const material = searchParams.get('material') || '';
  const sort = searchParams.get('sort') || 'featured';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    Promise.all([apiRequest('/api/catalog/shapes'), apiRequest('/api/catalog/categories')])
      .then(([sRes, cRes]) => {
        setShapes(sRes.shapes || []);
        setCategories(cRes.categories || []);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (presetType) params.set('type', presetType);
    if (search) params.set('search', search);
    if (shape) params.set('shape', shape);
    if (category && !presetType) params.set('category', category);
    if (material) params.set('material', material);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);

    apiRequest(`/api/catalog/products?${params.toString()}`)
      .then((res) => setProducts(res.products || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [presetType, search, shape, category, material, maxPrice, sort]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setLocalSearch('');
  };

  const hasFilters = Boolean(search || shape || category || material || maxPrice);

  return (
    <>
      <SeoHead
        title={pageTitle}
        description={`Browse EYEFINITY ${pageTitle.toLowerCase()} — filter by frame shape, material, and price with live virtual try-on and prescription lens options.`}
        canonicalPath={presetType === 'eyeglasses' ? '/eyeglasses' : presetType === 'sunglasses' ? '/sunglasses' : '/shop'}
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="h-section" style={{ marginBottom: 8 }}>{pageTitle}</h1>
          <p className="lead" style={{ marginBottom: 22 }}>
            Architectural Canadian eyewear — filter by silhouette shape, material, or price. All placeholder
            catalog products and pricing are configurable via the Admin Dashboard.
          </p>

          {/* Interactive Shape Filter Bar */}
          {shapes.length > 0 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => updateFilter('shape', '')}
                className={`btn btn-sm ${!shape ? 'btn-primary' : 'btn-outline'}`}
              >
                All Shapes
              </button>
              {shapes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateFilter('shape', shape === s.slug ? '' : s.slug)}
                  className={`btn btn-sm ${shape === s.slug ? 'btn-accent' : 'btn-outline'}`}
                  style={{ gap: 8 }}
                >
                  <span style={{ display: 'inline-flex', width: 28 }}>
                    <FrameShapeIcon shape={s.slug} size={28} />
                  </span>
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          {/* Controls Toolbar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              flexWrap: 'wrap',
              paddingBottom: 22,
              marginBottom: 28,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateFilter('search', localSearch.trim());
                }}
                style={{ position: 'relative', minWidth: 210, flex: '0 1 280px' }}
              >
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34, minHeight: 40, fontSize: 13 }}
                  placeholder="Search frame name, size, material..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                />
              </form>

              {!presetType && (
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                  value={category}
                  onChange={(e) => updateFilter('category', e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              )}

              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={material}
                onChange={(e) => updateFilter('material', e.target.value)}
                aria-label="Filter by material"
              >
                <option value="">All Materials</option>
                <option value="Acetate">Bio-Acetate</option>
                <option value="Titanium">Titanium / Steel</option>
                <option value="Leather">Optical Care</option>
              </select>

              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                aria-label="Filter by max price"
              >
                <option value="">Any Price (CAD)</option>
                <option value="50">Under C$ 50</option>
                <option value="140">Under C$ 140</option>
                <option value="160">Under C$ 160</option>
              </select>

              {hasFilters && (
                <button type="button" className="btn btn-outline btn-sm" onClick={clearAllFilters}>
                  <X size={13} /> Clear Filters
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                {products.length} {products.length === 1 ? 'item' : 'items'}
              </span>
              <SlidersHorizontal size={14} color="var(--ink-muted)" />
              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '64px 0', textAlign: 'center', color: 'var(--ink-muted)' }}>
              Loading EYEFINITY catalogue...
            </div>
          ) : products.length === 0 ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 56 }}>
              <Filter size={28} color="var(--ink-muted)" style={{ marginBottom: 12 }} />
              <h3 className="h-card" style={{ marginBottom: 8 }}>No frames matched your filters</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
                Try removing one or more filters or explore all silhouettes.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={clearAllFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {/* Contextual Lens Replacement Callout */}
          <div
            style={{
              marginTop: 56,
              padding: 28,
              background: 'var(--bg-ivory)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span className="eyebrow">ALREADY LOVE YOUR FRAMES?</span>
              <h3 className="h-card" style={{ marginTop: 4 }}>
                Keep your frames and upgrade to precision Canadian prescription lenses.
              </h3>
            </div>
            <Link to="/lens-replacement" className="btn btn-primary btn-sm">
              Explore Lens Replacement &rarr;
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
