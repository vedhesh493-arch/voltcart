import React from 'react';
import { PackageCheck } from 'lucide-react';

export default function CustomerOrders({ orders }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Order History</h1>
          <p className="page-subtitle">Track your recent VoltCart shipments and statuses</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card empty-state">
          <PackageCheck size={32} style={{ margin: '0 auto 10px', color: 'var(--blue)' }} />
          <div>You have not placed any orders yet.</div>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Items</th>
                <th>Shipping Address</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={{ fontWeight: 700, color: 'var(--blue)' }}>{order.id}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    {order.items.map((item, i) => (
                      <div key={i} style={{ fontSize: '0.82rem' }}>
                        {item.quantity}x {item.name}
                      </div>
                    ))}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: 240 }}>
                    <div>{order.customerName}</div>
                    <div style={{ fontSize: '0.78rem' }}>{order.address}</div>
                  </td>
                  <td style={{ fontWeight: 700 }}>${order.total.toLocaleString()}</td>
                  <td>
                    <span className={`status-badge status-${order.status}`}>{order.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
