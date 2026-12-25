import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  user,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        customerName,
        address,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      };
      const data = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAddress('');
      onOrderSuccess(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Your Cart ({cart.length})</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="empty-state">
              Your cart is empty. Add gadgets from the catalog to check out.
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="cart-item">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--blue)', fontWeight: 600 }}>
                    ${item.price.toLocaleString()} each
                  </div>
                </div>
                <div className="qty-controls">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                  >
                    <Minus size={13} />
                  </button>
                  <span style={{ minWidth: 20, textAlign: 'center', fontSize: '0.86rem' }}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="qty-btn"
                    disabled={item.quantity >= item.stock}
                    onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                  >
                    <Plus size={13} />
                  </button>
                  <button
                    type="button"
                    className="qty-btn"
                    style={{ marginLeft: 4, color: '#fca5a5' }}
                    onClick={() => onRemoveItem(item.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <form className="drawer-footer" onSubmit={handleCheckout}>
            <div className="total-line">
              <span>Total</span>
              <span>${total.toLocaleString()}</span>
            </div>

            {error && <div className="alert-error">{error}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="checkout-name">
                Recipient Name
              </label>
              <input
                id="checkout-name"
                type="text"
                className="form-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="checkout-address">
                Delivery Address
              </label>
              <textarea
                id="checkout-address"
                rows={2}
                className="form-textarea"
                placeholder="Street, Suite, City, State, ZIP"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-order btn-full" disabled={submitting}>
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
