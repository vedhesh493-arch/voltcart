import React, { useState } from 'react';
import { AlertTriangle, Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiFetch, getImageUrl } from '../api';

const CATEGORIES = ['mobiles', 'laptops', 'audio', 'wearables', 'accessories'];
const ORDER_STATUSES = ['Placed', 'Shipped', 'Delivered'];

const EMPTY_FORM = {
  name: '',
  category: 'mobiles',
  price: '',
  stock: '',
  specs: '',
  description: '',
};

export default function AdminDashboard({
  activeView,
  stats,
  products,
  orders,
  onRefresh,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      specs: product.specs.join(', '),
      description: product.description,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        specs: form.specs,
        description: form.description,
      };
      if (editingProduct) {
        await apiFetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const handleQuickRestock = async (product) => {
    await apiFetch(`/api/products/${product.id}`, {
      method: 'PUT',
      body: JSON.stringify({ stock: product.stock + 10 }),
    });
    await onRefresh();
  };

  const handleStatusChange = async (orderId, status) => {
    await apiFetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  };

  const maxCategoryRevenue = Math.max(
    1,
    ...(stats?.salesByCategory || []).map((c) => c.revenue)
  );

  return (
    <div>
      {activeView === 'overview' && (
        <>
          <div className="page-header">
            <div>
              <h1 className="page-title">Admin Dashboard</h1>
              <p className="page-subtitle">Real-time revenue, category analytics &amp; stock alerts</p>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total Revenue</div>
              <div className="kpi-value">
                ${(stats?.totalRevenue || 0).toLocaleString()}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Total Orders</div>
              <div className="kpi-value">{stats?.orderCount || 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Low Stock Alerts</div>
              <div className="kpi-value" style={{ color: 'var(--warning)' }}>
                {stats?.lowStockProducts?.length || 0}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Catalog Products</div>
              <div className="kpi-value">{products.length}</div>
            </div>
          </div>

          <div className="admin-grid-2">
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Sales by Category</h3>
              <div className="chart-bars">
                {(stats?.salesByCategory || []).map((item) => {
                  const widthPct = Math.round((item.revenue / maxCategoryRevenue) * 100);
                  return (
                    <div key={item.category} className="chart-row">
                      <span className="chart-cat">{item.category}</span>
                      <div className="chart-track">
                        <div className="chart-fill" style={{ width: `${widthPct}%` }} />
                      </div>
                      <span className="chart-val">${item.revenue.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <AlertTriangle size={18} color="var(--warning)" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Low Stock Alerts (≤ 5)</h3>
              </div>
              {!stats?.lowStockProducts?.length ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                  All products are sufficiently stocked.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stats.lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '8px 12px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--warning)', fontWeight: 600 }}>
                          {p.stock} remaining
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleQuickRestock(p)}
                      >
                        +10 Stock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {(activeView === 'orders' || activeView === 'overview') && (
        <div className="card table-wrap" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Order Management</h3>
          </div>
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={{ fontWeight: 700, color: 'var(--blue)' }}>{order.id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{order.customerName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      {order.address}
                    </div>
                  </td>
                  <td>
                    {order.items.map((item, i) => (
                      <div key={i} style={{ fontSize: '0.8rem' }}>
                        {item.quantity}x {item.name}
                      </div>
                    ))}
                  </td>
                  <td style={{ fontWeight: 700 }}>${order.total.toLocaleString()}</td>
                  <td>
                    <span className={`status-badge status-${order.status}`}>{order.status}</span>
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ width: 130, padding: '6px 8px', fontSize: '0.82rem' }}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeView === 'products' && (
        <div>
          <div className="page-header">
            <div>
              <h1 className="page-title">Product Inventory</h1>
              <p className="page-subtitle">Add, edit, restock, or remove electronics</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              <Plus size={16} />
              Add Product
            </button>
          </div>

          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Specs</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={getImageUrl(p.image)}
                          alt={p.name}
                          style={{ width: 48, height: 36, borderRadius: 6, objectFit: 'cover' }}
                        />
                        <span style={{ fontWeight: 600 }}>{p.name}</span>
                      </div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{p.category}</td>
                    <td style={{ fontWeight: 700 }}>${p.price.toLocaleString()}</td>
                    <td>
                      <span
                        className={`stock-tag ${
                          p.stock === 0 ? 'stock-out' : p.stock <= 5 ? 'stock-low' : 'stock-ok'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                      {p.specs.join(' · ')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(p)}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteProduct(p.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={15} />
              </button>
            </div>

            {formError && <div className="alert-error">{formError}</div>}

            <form onSubmit={handleSaveProduct}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="form-input"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Specs (comma separated)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="OLED 120Hz, 256GB, 5000mAh"
                  value={form.specs}
                  onChange={(e) => setForm({ ...form, specs: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
                {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
