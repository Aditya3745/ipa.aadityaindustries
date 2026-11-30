import React, { useState, useMemo } from 'react';
import { Package, Printer, History, ArrowDownRight, ArrowUpRight, Phone, Search, AlertTriangle, Box } from 'lucide-react';
import DataCard from '../../DataCard';
import ModalWrapper from '../../ModalWrapper';
import { cardStyle, inputStyle } from '../../../styles/formStyles';

export const StockModule = ({
  stock = [],
  sales = [],
  purchases = [],
  manufacturing = [],
  products = [],
  suppliers = [],
  printStockTable
}) => {
  const [selectedStockItem, setSelectedStockItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilterMode, setStockFilterMode] = useState('all'); // 'all' | 'low_stock' | 'out_of_stock'

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalStockUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockValuation = 0;

    stock.forEach(s => {
      const qty = Number(s.quantity || 0);
      const minQty = Number(s.min_quantity || 10);
      const prod = s.products || (products || []).find(p => p.product_id === s.product_id) || {};
      const rate = Number(prod.selling_rate || prod.purchase_rate || prod.unit_cost || prod.unit_price || prod.price || 0);

      totalStockUnits += qty;
      totalStockValuation += Math.max(0, qty) * rate;

      if (qty === 0) outOfStockCount++;
      else if (qty <= minQty) lowStockCount++;
    });

    return { totalStockUnits, lowStockCount, outOfStockCount, totalStockValuation, totalItems: stock.length };
  }, [stock, products]);

  // Filtered Stock Items
  const filteredStock = useMemo(() => {
    return stock.filter(s => {
      const prod = s.products || (products || []).find(p => p.product_id === s.product_id) || {};
      const prodName = (prod.product_name || s.product_id || '').toLowerCase();
      const stockId = (s.stock_id || '').toLowerCase();
      const location = (s.location || '').toLowerCase();

      const matchesSearch = prodName.includes(searchTerm.toLowerCase()) || stockId.includes(searchTerm.toLowerCase()) || location.includes(searchTerm.toLowerCase());

      const qty = Number(s.quantity || 0);
      const minQty = Number(s.min_quantity || 10);

      if (stockFilterMode === 'low_stock') return matchesSearch && qty > 0 && qty <= minQty;
      if (stockFilterMode === 'out_of_stock') return matchesSearch && qty === 0;
      return matchesSearch;
    });
  }, [stock, products, searchTerm, stockFilterMode]);

  // Compute full audit movement ledger for the selected product
  const movementLedger = useMemo(() => {
    if (!selectedStockItem) return [];
    const prodId = selectedStockItem.product_id;
    const events = [];

    // 1. Sales (OUT)
    (sales || []).forEach(sale => {
      (sale.sale_items || []).forEach(item => {
        if (item.product_id === prodId) {
          events.push({
            date: sale.sale_date || sale.created_at,
            type: 'Sale Order',
            direction: 'OUT',
            refId: sale.sale_id || sale.id,
            partyName: sale.customer_name || 'Customer',
            changeQty: -Math.abs(Number(item.quantity || 0))
          });
        }
      });
    });

    // 2. Purchases (IN)
    (purchases || []).forEach(pur => {
      (pur.purchase_items || []).forEach(item => {
        if (item.product_id === prodId) {
          events.push({
            date: pur.purchase_date || pur.created_at,
            type: 'Purchase Receipt',
            direction: 'IN',
            refId: pur.purchase_id || pur.id,
            partyName: pur.supplier_name || pur.vendor_name || 'Supplier',
            changeQty: Math.abs(Number(item.quantity || 0))
          });
        }
      });
    });

    // 3. Manufacturing Orders (IN)
    (manufacturing || []).forEach(mfg => {
      if (mfg.product_id === prodId && mfg.status === 'Completed') {
        const qty = Number(mfg.quantity_produced || mfg.quantity_to_produce || 0);
        if (qty > 0) {
          events.push({
            date: mfg.actual_completion_date || mfg.start_date || mfg.created_at,
            type: 'Mfg Production',
            direction: 'IN',
            refId: mfg.manufacturing_id,
            partyName: 'Factory Production',
            changeQty: Math.abs(qty)
          });
        }
      }
    });

    // Sort ascending by date to compute cumulative running balance
    events.sort((a, b) => new Date(a.date) - new Date(b.date));

    let runningBalance = 0;
    const eventsWithBalance = events.map(e => {
      runningBalance += e.changeQty;
      return {
        ...e,
        runningBalance
      };
    });

    // Return newest first for UI display
    return eventsWithBalance.reverse();
  }, [selectedStockItem, sales, purchases, manufacturing]);

  // Total summary stats for selected product
  const auditStats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    movementLedger.forEach(m => {
      if (m.changeQty > 0) totalIn += m.changeQty;
      else totalOut += Math.abs(m.changeQty);
    });
    return { totalIn, totalOut, totalTransactions: movementLedger.length };
  }, [movementLedger]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Package size={22} color="#f59e0b" /> Inventory Stock & Movement Ledger
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Track warehouse quantities, min-stock reorder levels, and real-time movement history.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {printStockTable && (
            <button
              onClick={printStockTable}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
              title="Print Stock Table"
            >
              <Printer size={16} /> Print Stock
            </button>
          )}
        </div>
      </div>

      {/* Directory Metrics Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Warehouse Stock</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{metrics.totalStockUnits} Units</strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Across {metrics.totalItems} Items</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Stock Valuation</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#10b981' }}>
            ₹{metrics.totalStockValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#10b981', fontWeight: 600 }}>Est. Inventory Value</span>
        </div>

        <div 
          onClick={() => setStockFilterMode(stockFilterMode === 'low_stock' ? 'all' : 'low_stock')}
          style={{ backgroundColor: metrics.lowStockCount > 0 ? '#fffbeb' : 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${metrics.lowStockCount > 0 ? '#fde68a' : '#e2e8f0'}`, cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: metrics.lowStockCount > 0 ? '#b45309' : '#64748b', fontWeight: 600 }}>Low Stock Alert (&le; Min)</span>
            {metrics.lowStockCount > 0 && <AlertTriangle size={15} color="#d97706" />}
          </div>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: metrics.lowStockCount > 0 ? '#b45309' : '#0f172a' }}>{metrics.lowStockCount} Items</strong>
          <span style={{ fontSize: '0.725rem', color: '#d97706', fontWeight: 600 }}>
            {stockFilterMode === 'low_stock' ? '✓ Filter Active' : 'Click to filter low stock'}
          </span>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div style={{ ...cardStyle, padding: '0.85rem 1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search stock by product name, stock ID, or location..." 
              style={{ ...inputStyle, paddingLeft: '2.25rem', marginBottom: 0 }} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.25rem', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
            <button
              type="button"
              onClick={() => setStockFilterMode('all')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: stockFilterMode === 'all' ? 'white' : 'none', color: stockFilterMode === 'all' ? '#0f172a' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              All ({stock.length})
            </button>
            <button
              type="button"
              onClick={() => setStockFilterMode('low_stock')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: stockFilterMode === 'low_stock' ? '#fffbeb' : 'none', color: stockFilterMode === 'low_stock' ? '#b45309' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ⚠️ Low Stock ({metrics.lowStockCount})
            </button>
            <button
              type="button"
              onClick={() => setStockFilterMode('out_of_stock')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: stockFilterMode === 'out_of_stock' ? '#fef2f2' : 'none', color: stockFilterMode === 'out_of_stock' ? '#dc2626' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              🚫 Out of Stock ({metrics.outOfStockCount})
            </button>
          </div>
        </div>
      </div>
      
      {/* Stock Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredStock.map((s, idx) => {
          const prod = s.products || (products || []).find(p => p.product_id === s.product_id) || {};
          const productName = prod.product_name || s.product_id;
          const reorderLevel = prod.reorder_level || s.min_quantity || 10;
          const isLow = Number(s.quantity || 0) <= Number(reorderLevel);

          const supplier = (suppliers || []).find(sup => sup.supplier_id === prod.supplier_id);
          const supplierPhone = supplier?.supp_comp_no || supplier?.supp_comp_person_no;

          return (
            <DataCard
              key={s.stock_id || idx}
              index={idx}
              icon={Package}
              iconColor={isLow ? "#ef4444" : "#10b981"}
              title={productName}
              subtitle={`Stock ID: ${s.stock_id} • Min: ${reorderLevel}`}
              status={isLow ? 'Low Stock' : 'In Stock'}
              statusColor={isLow ? '#ef4444' : '#10b981'}
              action={
                <div style={{ display: 'flex', gap: '0.4rem', width: '100%', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                  {isLow && supplierPhone ? (
                    <a
                      href={`tel:${supplierPhone}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', backgroundColor: '#10b981', color: 'white', padding: '4px 8px', borderRadius: '6px', textDecoration: 'none', fontWeight: 700, fontSize: '0.75rem', boxShadow: '0 2px 4px rgba(16,185,129,0.2)' }}
                    >
                      <Phone size={12} /> Call Supplier
                    </a>
                  ) : (
                    <div />
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedStockItem(s); }}
                    style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 8px', color: '#1e293b', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 700 }}
                  >
                    <History size={13} color="#3b82f6" /> Audit Log
                  </button>
                </div>
              }
              details={[
                { label: 'Current Qty', value: `${s.quantity} units`, color: isLow ? '#ef4444' : '#10b981' },
                { label: 'Est. Valuation', value: `₹${(Math.max(0, s.quantity) * Number(prod.selling_rate || prod.purchase_rate || prod.unit_cost || prod.unit_price || prod.price || 0)).toLocaleString('en-IN')}`, color: '#10b981' },
                { label: 'Warehouse', value: s.location || 'Main Warehouse' },
                { label: 'Assigned Supplier', value: supplier?.supp_comp_name || 'Not Assigned' }
              ]}
            />
          );
        })}
      </div>

      {filteredStock.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No stock records found matching your criteria.
        </div>
      )}

      {/* Stock Movement Audit Ledger Modal */}
      {selectedStockItem && (
        <ModalWrapper
          title={`Stock Movement Audit Ledger — ${selectedStockItem.products?.product_name || selectedStockItem.product_id}`}
          onClose={() => setSelectedStockItem(null)}
          maxWidth="750px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Top Summary Banner */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Current Stock</span>
                <h4 style={{ margin: '0.2rem 0 0 0', color: '#0f172a', fontSize: '1.25rem', fontWeight: 'bold' }}>
                  {selectedStockItem.quantity} units
                </h4>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#10b981', textTransform: 'uppercase', fontWeight: 600 }}>Total Inward (+)</span>
                <h4 style={{ margin: '0.2rem 0 0 0', color: '#10b981', fontSize: '1.25rem', fontWeight: 'bold' }}>
                  +{auditStats.totalIn}
                </h4>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#ef4444', textTransform: 'uppercase', fontWeight: 600 }}>Total Outward (-)</span>
                <h4 style={{ margin: '0.2rem 0 0 0', color: '#ef4444', fontSize: '1.25rem', fontWeight: 'bold' }}>
                  -{auditStats.totalOut}
                </h4>
              </div>
            </div>

            {/* Movement Table */}
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#334155' }}>
                Stock Movement History ({auditStats.totalTransactions} Events)
              </h4>

              {movementLedger.length === 0 ? (
                <p style={{ padding: '1rem', color: '#64748b', fontSize: '0.875rem' }}>
                  No movement transactions recorded for this product yet.
                </p>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', maxHeight: '300px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>
                        <th style={{ padding: '8px 12px' }}>Date</th>
                        <th style={{ padding: '8px 12px' }}>Event Type</th>
                        <th style={{ padding: '8px 12px' }}>Ref No</th>
                        <th style={{ padding: '8px 12px' }}>Party / Source</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Change Qty</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Running Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movementLedger.map((m, i) => (
                        <tr key={i} style={{ borderTop: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                            {(m.date || '').split('T')[0]}
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 600 }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.725rem',
                              backgroundColor: m.direction === 'IN' ? '#f0fdf4' : '#fef2f2',
                              color: m.direction === 'IN' ? '#16a34a' : '#dc2626'
                            }}>
                              {m.direction === 'IN' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                              {m.type}
                            </span>
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: '#0f172a' }}>{m.refId}</td>
                          <td style={{ padding: '8px 12px', color: '#475569' }}>{m.partyName}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: m.changeQty > 0 ? '#10b981' : '#ef4444' }}>
                            {m.changeQty > 0 ? `+${m.changeQty}` : m.changeQty}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: '#334155' }}>
                            {m.runningBalance}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
};

export default StockModule;
