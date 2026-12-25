import React, { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { apiFetch } from './api';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import CustomerHeader from './components/CustomerHeader';
import CustomerStore from './components/CustomerStore';
import CartDrawer from './components/CartDrawer';
import CustomerOrders from './components/CustomerOrders';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [activeView, setActiveView] = useState('store');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const loadAppData = useCallback(async (currentUser) => {
    if (!currentUser) return;
    const [prodRes, ordRes] = await Promise.all([
      apiFetch('/api/products'),
      apiFetch('/api/orders'),
    ]);
    setProducts(prodRes.products || []);
    setOrders(ordRes.orders || []);

    if (currentUser.role === 'admin') {
      const statsRes = await apiFetch('/api/admin/stats');
      setAdminStats(statsRes);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('voltcart_token');
    if (!token) {
      setBooting(false);
      return;
    }
    apiFetch('/api/auth/me')
      .then(async (res) => {
        setUser(res.user);
        setActiveView(res.user.role === 'admin' ? 'overview' : 'store');
        await loadAppData(res.user);
      })
      .catch(() => {
        localStorage.removeItem('voltcart_token');
      })
      .finally(() => setBooting(false));
  }, [loadAppData]);

  const handleAuthSuccess = async (token, loggedInUser) => {
    localStorage.setItem('voltcart_token', token);
    setUser(loggedInUser);
    setActiveView(loggedInUser.role === 'admin' ? 'overview' : 'store');
    await loadAppData(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('voltcart_token');
    setUser(null);
    setCart([]);
    setCartOpen(false);
    setOrders([]);
    setAdminStats(null);
    setSearch('');
    setCategory('all');
  };

  const handleAddToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (productId, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity: nextQty } : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleOrderSuccess = async (order) => {
    setCart([]);
    setCartOpen(false);
    setOrderSuccess(order);
    await loadAppData(user);
  };

  if (booting) {
    return (
      <div className="auth-screen">
        <div style={{ color: 'var(--blue)', fontWeight: 700 }}>Loading VoltCart...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (user.role === 'admin') {
    return (
      <div className="app-shell">
        <Sidebar
          user={user}
          activeView={activeView}
          onSelectView={setActiveView}
          cartCount={0}
          onOpenCart={() => {}}
          onLogout={handleLogout}
        />

        <main className="main-content">
          <AdminDashboard
            activeView={activeView}
            stats={adminStats}
            products={products}
            orders={orders}
            onRefresh={() => loadAppData(user)}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="store-shell">
      <CustomerHeader
        user={user}
        search={search}
        onSearchChange={setSearch}
        category={category}
        onSelectCategory={setCategory}
        activeView={activeView}
        onSelectView={setActiveView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onLogout={handleLogout}
      />

      <main className="store-main">
        {activeView === 'orders' ? (
          <CustomerOrders orders={orders} />
        ) : (
          <CustomerStore
            products={products}
            search={search}
            category={category}
            onSelectCategory={setCategory}
            onClearSearch={() => setSearch('')}
            onAddToCart={handleAddToCart}
          />
        )}
      </main>

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        user={user}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderSuccess={handleOrderSuccess}
      />

      {orderSuccess && (
        <div className="modal-backdrop" onClick={() => setOrderSuccess(null)}>
          <div
            className="modal-card"
            style={{ textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-tick">
              <Check size={32} strokeWidth={3} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 6 }}>
              Order Placed Successfully!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 14 }}>
              Order <strong style={{ color: 'var(--blue)' }}>{orderSuccess.id}</strong> for{' '}
              <strong>${orderSuccess.total.toLocaleString()}</strong> is now{' '}
              <strong>{orderSuccess.status}</strong>.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setOrderSuccess(null);
                  setActiveView('orders');
                }}
              >
                View My Orders
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setOrderSuccess(null)}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
