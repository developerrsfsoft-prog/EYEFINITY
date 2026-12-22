import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest, getCachedApiResponse } from '../api/client';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import { FrameShapeIcon } from '../components/ShapeIcons';

const CATEGORY_COPY = {
  'mens-eyeglasses': {
    title: "Men's Eyeglasses",
    eyebrow: "MEN'S OPTICAL COLLECTION",
    lead: 'Sharp rectangular, wayfarer, browline, aviator, and titanium frames — from everyday bestsellers under C$ 59 to studio signatures.',
  },
  'womens-eyeglasses': {
    title: "Women's Eyeglasses",
    eyebrow: "WOMEN'S OPTICAL COLLECTION",
    lead: 'Sculpted cat-eyes, featherlight wire rounds, geometric hexagons, and tailored bio-acetate frames crafted for effortless clarity.',
  },
  'kids-eyeglasses': {
    title: "Kids' Eyeglasses",
    eyebrow: "JUNIOR & KIDS' COLLECTION",
    lead: 'Impact-resistant, bendable TR90 optical frames sized for ages 5–14 with vibrant colours and all-day classroom comfort.',
  },
  'luxury-eyeglasses': {
    title: 'Luxury Eyeglasses',
    eyebrow: 'LUXURY ATELIER COLLECTION',
    lead: 'Flagship Japanese pure titanium, 18K-tone rimless, and 8mm hand-polished bio-acetate designer optical silhouettes.',
  },
};

export default function CatalogPage({
  presetType = 'eyeglasses',
  pageTitle = 'All Eyeglasses',
  eyebrow = 'EYEFINITY EYEGLASSES COLLECTION',
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const shape = searchParams.get('shape') || '';
  const category = searchParams.get('category') || '';
  const material = searchParams.get('material') || '';
  const sort = searchParams.get('sort') || 'featured';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const buildQueryPath = () => {
    const params = new URLSearchParams();
    if (presetType) params.set('type', presetType);
    if (search) params.set('search', search);
    if (shape) params.set('shape', shape);
    if (category) params.set('category', category);
    if (material) params.set('material', material);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);
    return `/api/catalog/products?${params.toString()}`;
  };

  const initialQueryPath = buildQueryPath();
  const initialProductsCache = getCachedApiResponse(initialQueryPath);
  const initialShapesCache = getCachedApiResponse('/api/catalog/shapes');
  const initialCategoriesCache = getCachedApiResponse('/api/catalog/categories');

  const [products, setProducts] = useState(initialProductsCache?.products || []);
  const [shapes, setShapes] = useState(initialShapesCache?.shapes || []);
  const [categories, setCategories] = useState(initialCategoriesCache?.categories || []);
  const [loading, setLoading] = useState(!initialProductsCache);

  const priceTierValue =
    maxPrice === '59' && !minPrice
      ? '0-59'
      : minPrice === '60' && maxPrice === '149'
      ? '60-149'
      : minPrice === '150' && !maxPrice
      ? '150+'
      : '';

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
    const queryPath = buildQueryPath();
    const cached = getCachedApiResponse(queryPath);
    if (cached?.products) {
      setProducts(cached.products);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    apiRequest(queryPath)
      .then((res) => {
        if (!cancelled) setProducts(res.products || []);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [presetType, search, shape, category, material, minPrice, maxPrice, sort]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const updatePriceTier = (tier) => {
    const next = new URLSearchParams(searchParams);
    next.delete('minPrice');
    next.delete('maxPrice');
    if (tier === '0-59') {
      next.set('maxPrice', '59');
    } else if (tier === '60-149') {
      next.set('minPrice', '60');
      next.set('maxPrice', '149');
    } else if (tier === '150+') {
      next.set('minPrice', '150');
    }
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setLocalSearch('');
  };

  const activeCopy = CATEGORY_COPY[category] || {
    title: pageTitle,
    eyebrow,
    lead: "Explore EYEFINITY's complete optical collection across Men's, Women's, Kids', and Luxury frames — every pair features 1-to-1 live Virtual Try-On and custom prescription lenses.",
  };

  const hasFilters = Boolean(search || shape || category || material || minPrice || maxPrice);
  const totalCatalogCount = categories.reduce((sum, c) => sum + Number(c.product_count || 0), 0);

  return (
    <>
      <SeoHead
        title={activeCopy.title}
        description={activeCopy.lead}
        canonicalPath={category ? `/eyeglasses?category=${category}` : '/eyeglasses'}
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">{activeCopy.eyebrow}</span>
          <h1 className="h-section" style={{ marginBottom: 8 }}>{activeCopy.title}</h1>
          <p className="lead" style={{ marginBottom: 20 }}>{activeCopy.lead}</p>

          {/* Primary Eyeglasses Category Tabs: All / Men's / Women's / Kids' / Luxury */}
          {categories.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => updateFilter('category', '')}
                className={`btn btn-sm ${!category ? 'btn-primary' : 'btn-outline'}`}
              >
                All Eyeglasses {totalCatalogCount ? `(${totalCatalogCount})` : ''}
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateFilter('category', category === c.slug ? '' : c.slug)}
                  className={`btn btn-sm ${category === c.slug ? 'btn-primary' : 'btn-outline'}`}
                >
                  {c.name.replace(' Eyeglasses', '')} ({c.product_count || 0})
                </button>
              ))}
            </div>
          )}

          {/* Interactive Shape Filter Bar */}
          {shapes.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => updateFilter('shape', '')}
                className={`btn btn-sm ${!shape ? 'btn-accent' : 'btn-outline'}`}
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
                  <span style={{ display: 'inline-flex', width: 26 }}>
                    <FrameShapeIcon shape={s.slug} size={26} />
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
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--ink-muted)',
                  }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 34, minHeight: 40, fontSize: 13 }}
                  placeholder="Search frame name, style, material..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                />
              </form>

              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={material}
                onChange={(e) => updateFilter('material', e.target.value)}
                aria-label="Filter by material"
              >
                <option value="">All Materials</option>
                <option value="Acetate">Bio-Acetate</option>
                <option value="Titanium">Titanium</option>
                <option value="TR90">Ultralight TR90</option>
                <option value="Steel">Stainless Steel</option>
              </select>

              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={priceTierValue}
                onChange={(e) => updatePriceTier(e.target.value)}
                aria-label="Filter by price range"
              >
                <option value="">Any Price (CAD)</option>
                <option value="0-59">C$ 0 – C$ 59</option>
                <option value="60-149">C$ 60 – C$ 149</option>
                <option value="150+">Luxury (C$ 150+)</option>
              </select>

              {hasFilters && (
                <button type="button" className="btn btn-outline btn-sm" onClick={clearAllFilters}>
                  <X size={13} /> Clear Filters
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                {products.length} {products.length === 1 ? 'frame' : 'frames'}
              </span>
              <SlidersHorizontal size={14} color="var(--ink-muted)" />
              <select
                className="select"
                style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Best Sellers</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '64px 0', textAlign: 'center', color: 'var(--ink-muted)' }}>
              Loading EYEFINITY eyeglasses...
            </div>
          ) : products.length === 0 ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 56 }}>
              <Filter size={28} color="var(--ink-muted)" style={{ marginBottom: 12 }} />
              <h3 className="h-card" style={{ marginBottom: 8 }}>No frames matched your filters</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
                Try removing one or more filters or explore all eyeglasses.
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
        </div>
      </section>
    </>
  );
}
