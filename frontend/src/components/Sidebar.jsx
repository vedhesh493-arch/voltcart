import React from 'react';
import {
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  ShoppingCart,
  Cpu,
  Zap,
} from 'lucide-react';

export default function Sidebar({
  user,
  activeView,
  onSelectView,
  cartCount,
  onOpenCart,
  onLogout,
}) {
  const isAdmin = user.role === 'admin';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-lockup" style={{ marginBottom: 0 }}>
          <div className="brand-icon">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <div className="brand-title">
            Volt<span>Cart</span>
          </div>
        </div>
      </div>

      <div className="user-pill">
        <div className="user-name">{user.name}</div>
        <span className="user-role">{user.role}</span>
      </div>

      <nav className="nav-list">
        {isAdmin ? (
          <>
            <button
              type="button"
              className={`nav-item ${activeView === 'overview' ? 'active' : ''}`}
              onClick={() => onSelectView('overview')}
            >
              <span className="nav-item-left">
                <LayoutDashboard size={17} />
                Dashboard
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView === 'products' ? 'active' : ''}`}
              onClick={() => onSelectView('products')}
            >
              <span className="nav-item-left">
                <Cpu size={17} />
                Products
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView === 'orders' ? 'active' : ''}`}
              onClick={() => onSelectView('orders')}
            >
              <span className="nav-item-left">
                <Package size={17} />
                Orders
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`nav-item ${activeView === 'store' ? 'active' : ''}`}
              onClick={() => onSelectView('store')}
            >
              <span className="nav-item-left">
                <ShoppingBag size={17} />
                Gadgets
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView === 'orders' ? 'active' : ''}`}
              onClick={() => onSelectView('orders')}
            >
              <span className="nav-item-left">
                <Package size={17} />
                My Orders
              </span>
            </button>
            <button type="button" className="nav-item" onClick={onOpenCart}>
              <span className="nav-item-left">
                <ShoppingCart size={17} />
                Cart Drawer
              </span>
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </button>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <button type="button" className="nav-item" onClick={onLogout}>
          <span className="nav-item-left">
            <LogOut size={17} />
            Sign Out
          </span>
        </button>
      </div>
    </aside>
  );
}
