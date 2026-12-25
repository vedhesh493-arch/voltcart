import React, { useMemo, useState } from 'react';
import { ShoppingCart, SlidersHorizontal, Tag, X } from 'lucide-react';
import { getImageUrl } from '../api';

const CATEGORIES = ['all', 'mobiles', 'laptops', 'audio', 'wearables', 'accessories'];

export default function CustomerStore({
  products,
  search,
  category,
  onSelectCategory,
  onClearSearch,
  onAddToCart,
}) {
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (min !== null && Number.isFinite(min) && p.price < min) return false;
      if (max !== null && Number.isFinite(max) && p.price > max) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.specs.some((s) => s.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, search, category, minPrice, maxPrice, inStockOnly, sortBy]);

  const clearFilters = () => {
    onSelectCategory('all');
    onClearSearch();
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('featured');
  };

  return (
    <div>
      {/* Offer Banner */}
      <div className="offer-banner">
        <div>
          <span className="offer-tag">VoltCart Tech Fest</span>
          <h1 className="offer-title">Upgrade Your Setup — Up to 25% Off Flagship Gear</h1>
          <p className="offer-sub">
            Fast dispatch on Titan-grade smartphones, OLED laptops, ANC audio &amp; GaN power.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <Tag size={20} />
          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Free Express Delivery</span>
        </div>
      </div>

      <div className="store-layout">
        {/* Left Filter Panel */}
        <aside className="filter-panel">
          <div className="filter-header">
            <span className="filter-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={15} />
              Filters
            </span>
            <button type="button" className="filter-clear" onClick={clearFilters}>
              Clear All
            </button>
          </div>

          <div className="filter-section">
            <div className="filter-section-title">Category</div>
            <div className="filter-radio-list">
              {CATEGORIES.map((cat) => (
                <label key={cat} className="filter-check-label">
                  <input
                    type="radio"
                    name="filter-category"
                    checked={category === cat}
                    onChange={() => onSelectCategory(cat)}
                  />
                  <span>{cat === 'all' ? 'All Categories' : cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <div className="filter-section-title">Price Range ($)</div>
            <div className="price-inputs">
              <input
                type="number"
                min="0"
                placeholder="Min"
                className="price-input"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                className="price-input"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-section">
            <div className="filter-section-title">Availability</div>
            <label className="filter-check-label">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Main Product Area */}
        <div>
          <div className="results-bar">
            <div className="results-count">
              Showing <strong>{filteredProducts.length}</strong> of{' '}
              <strong>{products.length}</strong> products
            </div>

            <div className="sort-wrap">
              <label htmlFor="sort-select" style={{ color: 'var(--text-secondary)' }}>
                Sort by:
              </label>
              <select
                id="sort-select"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="card empty-state">
              No products match your filters. Try clearing filters or searching another term.
            </div>
          ) : (
            <div className="product-grid">
              {filteredProducts.map((product) => {
                const stockClass =
                  product.stock === 0
                    ? 'stock-out'
                    : product.stock <= 5
                    ? 'stock-low'
                    : 'stock-ok';
                const stockLabel =
                  product.stock === 0
                    ? 'Out of stock'
                    : product.stock <= 5
                    ? `Only ${product.stock} left`
                    : `${product.stock} in stock`;

                return (
                  <div
                    key={product.id}
                    className="product-card"
                    onClick={() => setSelectedProduct(product)}
                  >
                    <div>
                      <div className="product-card-img-wrap">
                        <img
                          src={getImageUrl(product.image)}
                          alt={product.name}
                          className="product-card-img"
                        />
                      </div>
                      <div className="product-card-cat">{product.category}</div>
                      <div className="product-card-title">{product.name}</div>
                      <div className="product-card-specs">
                        {product.specs.slice(0, 2).map((spec, idx) => (
                          <span key={idx} className="spec-pill">
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="product-card-bottom">
                      <div className="price-stock-row">
                        <span className="product-price">${product.price.toLocaleString()}</span>
                        <span className={`stock-tag ${stockClass}`}>{stockLabel}</span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-cart btn-sm btn-full"
                        disabled={product.stock === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart(product);
                        }}
                      >
                        <ShoppingCart size={14} />
                        Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Product Detail Popup */}
      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div
            className="modal-card modal-card-wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <span className="product-card-cat" style={{ fontSize: '0.78rem' }}>
                {selectedProduct.category}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedProduct(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="detail-grid">
              <div className="detail-img-box">
                <img
                  src={getImageUrl(selectedProduct.image)}
                  alt={selectedProduct.name}
                  style={{ width: '100%', maxHeight: 170, objectFit: 'contain' }}
                />
              </div>

              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 6 }}>
                  {selectedProduct.name}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 12 }}>
                  {selectedProduct.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <span style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                    ${selectedProduct.price.toLocaleString()}
                  </span>
                  <span
                    className={`stock-tag ${
                      selectedProduct.stock === 0
                        ? 'stock-out'
                        : selectedProduct.stock <= 5
                        ? 'stock-low'
                        : 'stock-ok'
                    }`}
                  >
                    {selectedProduct.stock === 0
                      ? 'Out of stock'
                      : `${selectedProduct.stock} in stock`}
                  </span>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: 'var(--text-secondary)',
                      marginBottom: 6,
                    }}
                  >
                    Key Specifications
                  </div>
                  <div className="product-card-specs">
                    {selectedProduct.specs.map((spec, idx) => (
                      <span key={idx} className="spec-pill" style={{ fontSize: '0.8rem', padding: '4px 8px' }}>
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-cart btn-full"
                  disabled={selectedProduct.stock === 0}
                  onClick={() => {
                    onAddToCart(selectedProduct);
                    setSelectedProduct(null);
                  }}
                >
                  <ShoppingCart size={16} />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
