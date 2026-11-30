import React, { useState, useMemo } from 'react';
import { Plus, Printer, TrendingUp, IndianRupee, Search, Store } from 'lucide-react';
import DataCard from '../../DataCard';
import PaymentDialog from '../../PaymentDialog';
import { recordInvoicePayment } from '../../../utils/paymentService';
import { cardStyle, inputStyle } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const SellModule = ({
  sales = [],
  setCurrentView,
  printSalesTable,
  printSingleSale,
  setEditTransactionData,
  onRefresh
}) => {
  const [payingSale, setPayingSale] = useState(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'dues' | 'delivered'

  // Directory Stats
  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let totalCollected = 0;
    let totalDuesReceivable = 0;

    sales.forEach(s => {
      const grandTotal = Number(s.grand_total || 0);
      const paid = Number(s.amount_paid ?? s.advance_amount ?? 0);
      const due = Math.max(0, grandTotal - paid);

      totalRevenue += grandTotal;
      totalCollected += paid;
      totalDuesReceivable += due;
    });

    return { totalRevenue, totalCollected, totalDuesReceivable, count: sales.length };
  }, [sales]);

  // Filtered Sales
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const saleId = (s.sale_id || s.id || '').toLowerCase();
      const customerName = (s.customer_name || '').toLowerCase();
      const status = (s.order_status || '').toLowerCase();

      const matchesSearch = saleId.includes(searchTerm.toLowerCase()) || customerName.includes(searchTerm.toLowerCase()) || status.includes(searchTerm.toLowerCase());

      const grandTotal = Number(s.grand_total || 0);
      const paid = Number(s.amount_paid ?? s.advance_amount ?? 0);
      const due = Math.max(0, grandTotal - paid);

      if (filterMode === 'dues') return matchesSearch && due > 0.01;
      if (filterMode === 'delivered') return matchesSearch && s.order_status === 'Delivered';
      return matchesSearch;
    });
  }, [sales, searchTerm, filterMode]);

  const handleOpenPayDue = (s) => {
    const grandTotal = Number(s.grand_total || 0);
    const paid = Number(s.amount_paid ?? s.advance_amount ?? 0);
    const due = Math.max(0, grandTotal - paid);

    if (due <= 0.01) {
      toast.success('No pending dues on this sale invoice.');
      return;
    }

    setPayingSale({
      ...s,
      calculatedDue: due,
      currentPaid: paid,
      grandTotal
    });
  };

  const handleConfirmPayment = async ({ amount, paymentMethod, paymentDate }) => {
    if (!payingSale) return;
    setIsProcessingPay(true);
    try {
      const res = await recordInvoicePayment({
        invoiceType: 'sale',
        invoiceId: payingSale.sale_id || payingSale.id,
        amount,
        paymentMethod,
        paymentDate,
        partyId: payingSale.customer_id,
        partyName: payingSale.customer_name,
        currentGrandTotal: payingSale.grandTotal,
        currentAmountPaid: payingSale.currentPaid
      });

      if (!res.success) throw new Error(res.error?.message || 'Failed to record payment');

      toast.success(`Payment of ₹${amount.toLocaleString('en-IN')} recorded for Invoice ${payingSale.sale_id}!`);
      setPayingSale(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Pay due error:', err);
      toast.error('Payment failed: ' + (err.message || ''));
    } finally {
      setIsProcessingPay(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Store size={22} color="#10b981" /> Sales Invoices & Orders
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Create new sales bills, manage customer billing, record dues, and print invoices.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {printSalesTable && (
            <button
              onClick={printSalesTable}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
              title="Print Sales Table"
            >
              <Printer size={16} /> Print Table
            </button>
          )}
          <button
            onClick={() => setCurrentView('create_sale')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(16,185,129,0.2)' }}
          >
            <Plus size={16} /> New Sale
          </button>
        </div>
      </div>

      {/* Directory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Billed Revenue</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>
            ₹{metrics.totalRevenue.toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Across {metrics.count} Invoices</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Collected Cash</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#10b981' }}>
            ₹{metrics.totalCollected.toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#10b981', fontWeight: 600 }}>Received Amount</span>
        </div>

        <div style={{ backgroundColor: metrics.totalDuesReceivable > 0 ? '#fef2f2' : 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${metrics.totalDuesReceivable > 0 ? '#fecaca' : '#e2e8f0'}` }}>
          <span style={{ fontSize: '0.75rem', color: metrics.totalDuesReceivable > 0 ? '#991b1b' : '#64748b', fontWeight: 600 }}>Pending Dues Receivable</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: metrics.totalDuesReceivable > 0 ? '#dc2626' : '#10b981' }}>
            ₹{metrics.totalDuesReceivable.toLocaleString('en-IN')} (Dr)
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#dc2626', fontWeight: 600 }}>Customer Outstanding</span>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div style={{ ...cardStyle, padding: '0.85rem 1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search by invoice ID, customer name, or status..." 
              style={{ ...inputStyle, paddingLeft: '2.25rem', marginBottom: 0 }} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.25rem', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterMode === 'all' ? 'white' : 'none', color: filterMode === 'all' ? '#0f172a' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              All ({sales.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('dues')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterMode === 'dues' ? '#fef2f2' : 'none', color: filterMode === 'dues' ? '#dc2626' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ⚠️ Dues Pending (Dr)
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('delivered')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterMode === 'delivered' ? '#f0fdf4' : 'none', color: filterMode === 'delivered' ? '#047857' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ✓ Delivered
            </button>
          </div>
        </div>
      </div>

      {/* Sales Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredSales.map((s, idx) => {
          const grandTotal = Number(s.grand_total || 0);
          const paid = Number(s.amount_paid ?? s.advance_amount ?? 0);
          const due = Math.max(0, grandTotal - paid);
          const isFullyPaid = due <= 0.01;

          return (
            <DataCard
              key={s.sale_id || idx}
              index={idx}
              icon={TrendingUp}
              iconColor="#10b981"
              title={s.customer_name || 'Customer'}
              subtitle={`Inv: ${s.sale_id} • ${(s.sale_date || s.created_at || '').split('T')[0]}`}
              status={isFullyPaid ? 'Payment Done' : (paid > 0 ? 'Partial' : 'Pending')}
              statusColor={isFullyPaid ? '#10b981' : (paid > 0 ? '#3b82f6' : '#f59e0b')}
              onEdit={() => { setEditTransactionData(s); setCurrentView('create_sale'); }}
              action={
                <div style={{ display: 'flex', gap: '0.4rem', width: '100%', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); printSingleSale(s); }} 
                    style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '5px 10px', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700 }}
                  >
                    <Printer size={13} /> Print Bill
                  </button>
                  {!isFullyPaid && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleOpenPayDue(s); }} 
                      style={{ background: '#10b981', border: 'none', borderRadius: '6px', padding: '5px 10px', color: 'white', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 2px 4px rgba(16,185,129,0.2)' }}
                    >
                      <IndianRupee size={13} /> Pay Due
                    </button>
                  )}
                </div>
              }
              details={[
                { label: 'Total Bill', value: `₹${grandTotal.toLocaleString('en-IN')}` },
                { label: 'Received', value: `₹${paid.toLocaleString('en-IN')}`, color: '#10b981' },
                { label: 'Due Balance', value: `₹${due.toLocaleString('en-IN')}`, color: due > 0 ? '#ef4444' : '#10b981' },
                { label: 'Order Status', value: s.order_status || 'Delivered', color: s.order_status === 'Delivered' ? '#10b981' : '#f59e0b' }
              ]}
            />
          );
        })}
      </div>

      {filteredSales.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No sale invoices found matching your criteria.
        </div>
      )}

      {payingSale && (
        <PaymentDialog
          isOpen={!!payingSale}
          onClose={() => setPayingSale(null)}
          title={`Record Payment — Invoice ${payingSale.sale_id}`}
          invoiceId={payingSale.sale_id}
          partyName={payingSale.customer_name}
          dueAmount={payingSale.calculatedDue}
          onConfirm={handleConfirmPayment}
          isLoading={isProcessingPay}
        />
      )}
    </div>
  );
};

export default SellModule;
