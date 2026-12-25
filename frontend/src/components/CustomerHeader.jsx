import React from 'react';
import { LogOut, Package, Search, ShoppingCart, Zap } from 'lucide-react';

const CATEGORIES = ['all', 'mobiles', 'laptops', 'audio', 'wearables', 'accessories'];

export default function CustomerHeader({
  user,
  search,
  onSearchChange,
  category,
  onSelectCategory,
  activeView,
  onSelectView,
  cartCount,
  onOpenCart,
  onLogout,
}) {
  return (
    <>
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="header-logo-btn"
            onClick={() => onSelectView('store')}
          >
            <div className="brand-icon brand-icon-light">
              <Zap size={18} strokeWidth={2.5} />
            </div>
            <div className="brand-title header-brand-title">
              Volt<span>Cart</span>
            </div>
          </button>

          <div className="header-search-wrap">
            <input
              type="text"
              className="header-search-input"
              placeholder="Search for phones, laptops, audio, wearables and more..."
              value={search}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'store') onSelectView('store');
              }}
            />
            <Search size={18} className="header-search-icon" />
          </div>

          <div className="header-actions">
            <span className="header-user-name">Hi, {user.name.split(' ')[0]}</span>

            <button
              type="button"
              className={`header-nav-btn ${activeView === 'orders' ? 'active' : ''}`}
              onClick={() =>
                onSelectView(activeView === 'orders' ? 'store' : 'orders')
              }
            >
              <Package size={16} />
              My Orders
            </button>

            <button type="button" className="header-nav-btn" onClick={onOpenCart}>
              <ShoppingCart size={16} />
              Cart
              {cartCount > 0 && <span className="header-cart-badge">{cartCount}</span>}
            </button>

            <button type="button" className="header-nav-btn" onClick={onLogout}>
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="category-strip">
        <div className="category-strip-inner">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-tab ${activeView === 'store' && category === cat ? 'active' : ''}`}
              onClick={() => {
                onSelectCategory(cat);
                if (activeView !== 'store') onSelectView('store');
              }}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
