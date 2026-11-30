import React from 'react';
import { Users, Package, ShoppingCart, ShoppingBag, ArrowRight, Phone, ArrowUpRight, ArrowDownRight, Plus, Scissors, PhoneCall, Settings, CreditCard, Layers } from 'lucide-react';

export const OverviewModule = ({ data, setCurrentView }) => {
  const { customers, products, sales, purchases, transactions, suppliers, stock } = data;

  const totalRevenue = sales.reduce((sum, sale) => sum + (Number(sale.grand_total) || 0), 0);
  
  // Financial metrics
  const totalReceivables = customers.reduce((sum, c) => sum + Math.max(0, Number(c.customer_balance || c.balance || c.outstanding_balance || 0)), 0);
  const totalPayables = suppliers.reduce((sum, s) => sum + Math.max(0, Number(s.supplier_balance || s.balance || s.opening_balance || 0)), 0);
  const netBalance = totalReceivables - totalPayables;

  // Stock alerts
  const lowStockItems = (stock || []).filter(item => Number(item.quantity || 0) <= Number(item.min_quantity || 0));

  const StatCard = ({ title, value, icon: Icon, color, onClick, subtitle }) => (
    <div 
      style={{ backgroundColor: 'white', padding: '1.35rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', cursor: onClick ? 'pointer' : 'default', transition: 'transform 0.2s, box-shadow 0.2s', borderLeft: `4px solid ${color}`, border: '1px solid #e2e8f0', borderLeftWidth: '4px' }}
      onClick={onClick}
      onMouseOver={(e) => onClick && (e.currentTarget.style.transform = 'translateY(-2px)')}
      onMouseOut={(e) => onClick && (e.currentTarget.style.transform = 'translateY(0)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', margin: 0 }}>{title}</p>
          <h3 style={{ color: '#0f172a', fontSize: '1.4rem', fontWeight: '800', margin: 0 }}>{value}</h3>
          {subtitle && <p style={{ color: '#64748b', fontSize: '0.725rem', marginTop: '0.35rem', margin: 0 }}>{subtitle}</p>}
        </div>
        <div style={{ backgroundColor: `${color}15`, padding: '0.65rem', borderRadius: '10px' }}>
          <Icon size={22} color={color} />
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header & Quick Action Launchpad */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', color: '#0f172a', margin: 0, fontWeight: 800 }}>Dashboard Overview</h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Welcome to Aaditya Industries ERP - Live business health & rapid actions.
          </p>
        </div>

        {/* Quick Action Shortcuts Bar */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setCurrentView('create_sale')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(16,185,129,0.2)' }}
          >
            <Plus size={15} /> New Sale
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('create_purchase')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(59,130,246,0.2)' }}
          >
            <Plus size={15} /> New Purchase
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('seat_cutting')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', backgroundColor: '#e1f5ee', color: '#0f6e56', border: '1px solid #0f6e56', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <Scissors size={15} /> Seat Cutting & Quote
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('followup')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #93c5fd', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <PhoneCall size={15} /> Priority Follow-ups
          </button>
        </div>
      </div>

      {/* Financial Health Section */}
      <div>
        <h3 style={{ fontSize: '1rem', color: '#475569', marginBottom: '0.75rem', marginTop: 0, fontWeight: 700 }}>💰 Financial Position & Cashflow</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <StatCard 
            title="Total Receivables (To Collect)" 
            value={`₹${totalReceivables.toLocaleString('en-IN')}`} 
            icon={Users} 
            color="#10b981" 
            onClick={() => setCurrentView('contact')}
            subtitle="Outstanding money owed by Customers"
          />
          <StatCard 
            title="Total Payables (To Pay)" 
            value={`₹${totalPayables.toLocaleString('en-IN')}`} 
            icon={ShoppingCart} 
            color="#ef4444"
            onClick={() => setCurrentView('contact')}
            subtitle="Outstanding balance owed to Suppliers"
          />
          <StatCard 
            title="Net Cash Balance Position" 
            value={`₹${Math.abs(netBalance).toLocaleString('en-IN')}`} 
            icon={ShoppingBag} 
            color={netBalance >= 0 ? "#3b82f6" : "#f59e0b"}
            subtitle={netBalance >= 0 ? "Positive Cashflow Health" : "Pending Payables Exceed Receivables"}
          />
        </div>
      </div>

      {/* Low Stock Critical Alerts */}
      {lowStockItems.length > 0 && (
        <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1.25rem' }}>
          <h3 style={{ margin: '0 0 0.85rem 0', color: '#b45309', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
            <Package size={18} color="#d97706" /> Critical Low Stock Inventory Alerts ({lowStockItems.length})
          </h3>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {lowStockItems.slice(0, 5).map((item, idx) => {
              const prod = item.products || (products || []).find(p => p.product_id === item.product_id) || {};
              const supplier = (suppliers || []).find(s => s.supplier_id === prod.supplier_id);
              const phone = supplier?.supp_comp_no || supplier?.supp_comp_person_no;
              return (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #fde68a', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '0.875rem' }}>{prod.product_name || `Product ID: ${item.product_id}`}</div>
                    {supplier && (
                      <div style={{ fontSize: '0.775rem', color: '#475569', marginTop: '0.15rem' }}>
                        Supplier: <strong>{supplier.supp_comp_name}</strong> {phone ? `(${phone})` : ''}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <span style={{ color: '#dc2626', fontWeight: '800', fontSize: '0.825rem' }}>Stock: {item.quantity} (Reorder: {item.min_quantity})</span>
                    {phone ? (
                      <a
                        href={`tel:${phone}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#10b981', color: 'white', padding: '0.35rem 0.75rem', borderRadius: '6px', textDecoration: 'none', fontWeight: '700', fontSize: '0.775rem', boxShadow: '0 2px 4px rgba(16,185,129,0.2)' }}
                      >
                        <Phone size={13} /> Call Vendor
                      </a>
                    ) : (
                      <span style={{ fontSize: '0.725rem', color: '#94a3b8' }}>No vendor assigned</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h3 style={{ fontSize: '1rem', color: '#475569', marginBottom: '0.75rem', fontWeight: 700 }}>📊 Operational Performance</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <StatCard 
            title="Total Revenue" 
            value={`₹${totalRevenue.toLocaleString('en-IN')}`} 
            icon={ShoppingCart} 
            color="#3b82f6" 
            onClick={() => setCurrentView('sell')}
          />
          <StatCard 
            title="Total Sales Invoices" 
            value={sales.length} 
            icon={ShoppingBag} 
            color="#10b981"
            onClick={() => setCurrentView('sell')}
          />
          <StatCard 
            title="Total Customers" 
            value={customers.length} 
            icon={Users} 
            color="#8b5cf6"
            onClick={() => setCurrentView('contact')}
          />
          <StatCard 
            title="Total Catalog Products" 
            value={products.length} 
            icon={Package} 
            color="#f59e0b"
            onClick={() => setCurrentView('product')}
          />
        </div>
      </div>

      {/* Enhanced Recent Transactions Section */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1rem', fontWeight: 700 }}>Recent Transactions Ledger</h3>
          <button 
            onClick={() => setCurrentView('accounts')}
            style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.825rem', fontWeight: '700' }}
          >
            View Full Accounts <ArrowRight size={15} />
          </button>
        </div>
        <div style={{ padding: '0.5rem 1.25rem' }}>
          {transactions.slice(0, 6).map((txn, idx) => {
            const isIncome = (txn.transaction_type || '').toLowerCase() === 'income';
            const formattedDate = (txn.payment_date || txn.transaction_date || txn.created_at || '').split('T')[0];
            const desc = txn.description || (txn.reference_id ? `Ref: ${txn.reference_id}` : (isIncome ? 'General Income Received' : 'Expense Payment Made'));
            
            return (
              <div 
                key={txn.transaction_id || idx} 
                style={{ 
                  padding: '0.8rem 0', 
                  borderBottom: idx !== 5 && idx !== transactions.length - 1 ? '1px solid #f1f5f9' : 'none', 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  gap: '1rem'
                }}
              >
                {/* Left: Direction Badge + Details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                  <div style={{ 
                    width: '34px', 
                    height: '34px', 
                    borderRadius: '50%', 
                    backgroundColor: isIncome ? '#f0fdf4' : '#fef2f2',
                    border: `1px solid ${isIncome ? '#bbf7d0' : '#fecaca'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {isIncome ? <ArrowUpRight size={18} color="#16a34a" /> : <ArrowDownRight size={18} color="#dc2626" />}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: '700', color: '#0f172a', fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {desc}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#64748b', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                      <span>{formattedDate}</span>
                      {txn.reference_id && (
                        <span style={{ backgroundColor: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', color: '#475569', fontWeight: 600 }}>
                          {txn.reference_id}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Amount & Mode Badge */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ margin: 0, fontWeight: '800', fontSize: '0.95rem', color: isIncome ? '#16a34a' : '#dc2626' }}>
                    {isIncome ? '+' : '-'}₹{Number(txn.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: '10px', backgroundColor: '#f1f5f9', color: '#475569', fontWeight: 600 }}>
                    {txn.account_type || txn.payment_method || 'Cash'}
                  </span>
                </div>
              </div>
            );
          })}

          {transactions.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
              No recent transactions recorded.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
