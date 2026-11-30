import React, { useState, useMemo } from 'react';
import { Plus, Printer, ShoppingCart, IndianRupee, Search } from 'lucide-react';
import DataCard from '../../DataCard';
import PaymentDialog from '../../PaymentDialog';
import { recordInvoicePayment } from '../../../utils/paymentService';
import { cardStyle, inputStyle } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const PurchaseModule = ({
  purchases = [],
  setCurrentView,
  printPurchasesTable,
  printSinglePurchase,
  setEditTransactionData,
  onRefresh
}) => {
  const [payingPurchase, setPayingPurchase] = useState(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'delivered'

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalPurchaseVal = 0;
    let totalPaidVal = 0;
    let totalDueVal = 0;

    purchases.forEach(p => {
      const grandTotal = Number(p.grand_total || 0);
      const paid = Number(p.amount_paid ?? p.advance_amount ?? 0);
      const due = Math.max(0, grandTotal - paid);

      totalPurchaseVal += grandTotal;
      totalPaidVal += paid;
      totalDueVal += due;
    });

    return { totalPurchaseVal, totalPaidVal, totalDueVal, count: purchases.length };
  }, [purchases]);

  // Filtered Purchases
  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const poId = (p.purchase_id || '').toLowerCase();
      const supplierName = (p.supplier_name || p.vendor_name || '').toLowerCase();
      const status = (p.order_status || '').toLowerCase();

      const matchesSearch = poId.includes(searchTerm.toLowerCase()) || supplierName.includes(searchTerm.toLowerCase()) || status.includes(searchTerm.toLowerCase());

      const grandTotal = Number(p.grand_total || 0);
      const paid = Number(p.amount_paid ?? p.advance_amount ?? 0);
      const due = Math.max(0, grandTotal - paid);

      if (filterMode === 'pending') return matchesSearch && due > 0.01;
      if (filterMode === 'delivered') return matchesSearch && p.order_status === 'Delivered';
      return matchesSearch;
    });
  }, [purchases, searchTerm, filterMode]);

  const handleOpenPayDue = (p) => {
    const grandTotal = Number(p.grand_total || 0);
    const paid = Number(p.amount_paid ?? p.advance_amount ?? 0);
    const due = Math.max(0, grandTotal - paid);

    if (due <= 0.01) {
      toast.success('No pending dues on this purchase order.');
      return;
    }

    setPayingPurchase({
      ...p,
      calculatedDue: due,
      currentPaid: paid,
      grandTotal
    });
  };

  const handleConfirmPayment = async ({ amount, paymentMethod, paymentDate }) => {
    if (!payingPurchase) return;
    setIsProcessingPay(true);
    try {
      const res = await recordInvoicePayment({
        invoiceType: 'purchase',
        invoiceId: payingPurchase.purchase_id || payingPurchase.id,
        amount,
        paymentMethod,
        paymentDate,
        partyId: payingPurchase.supplier_id,
        partyName: payingPurchase.supplier_name || payingPurchase.vendor_name,
        currentGrandTotal: payingPurchase.grandTotal,
        currentAmountPaid: payingPurchase.currentPaid
      });

      if (!res.success) throw new Error(res.error?.message || 'Failed to record payment');

      toast.success(`Payment of ₹${amount.toLocaleString('en-IN')} recorded for PO ${payingPurchase.purchase_id}!`);
      setPayingPurchase(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Purchase pay due error:', err);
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
            <ShoppingCart size={22} color="#3b82f6" /> Purchases & Vendor Orders
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Record raw material purchase orders, vendor invoices, and track supplier payment settlements.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {printPurchasesTable && (
            <button
              onClick={printPurchasesTable}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
              title="Print Purchases Table"
            >
              <Printer size={16} /> Print Table
            </button>
          )}
          <button
            onClick={() => setCurrentView('create_purchase')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(59,130,246,0.2)' }}
          >
            <Plus size={16} /> New Purchase
          </button>
        </div>
      </div>

      {/* Directory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Purchased Value</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>
            ₹{metrics.totalPurchaseVal.toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Across {metrics.count} Purchase Orders</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Paid to Vendors</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#10b981' }}>
            ₹{metrics.totalPaidVal.toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#10b981', fontWeight: 600 }}>Settled Amount</span>
        </div>

        <div style={{ backgroundColor: metrics.totalDueVal > 0 ? '#fffbeb' : 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${metrics.totalDueVal > 0 ? '#fde68a' : '#e2e8f0'}` }}>
          <span style={{ fontSize: '0.75rem', color: metrics.totalDueVal > 0 ? '#b45309' : '#64748b', fontWeight: 600 }}>Pending Payables Due</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: metrics.totalDueVal > 0 ? '#d97706' : '#10b981' }}>
            ₹{metrics.totalDueVal.toLocaleString('en-IN')} (Cr)
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#d97706', fontWeight: 600 }}>Owed to suppliers</span>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div style={{ ...cardStyle, padding: '0.85rem 1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search by PO ID, supplier name, or order status..." 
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
              All ({purchases.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterMode === 'pending' ? '#fffbeb' : 'none', color: filterMode === 'pending' ? '#b45309' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ⚠️ Pending Dues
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

      {/* Purchases Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredPurchases.map((p, idx) => {
          const grandTotal = Number(p.grand_total || 0);
          const paid = Number(p.amount_paid ?? p.advance_amount ?? 0);
          const due = Math.max(0, grandTotal - paid);
          const isFullyPaid = due <= 0.01;

          return (
            <DataCard
              key={p.purchase_id || idx}
              index={idx}
              icon={ShoppingCart}
              iconColor="#3b82f6"
              title={`PO: ${p.purchase_id}`}
              subtitle={`${p.supplier_name || p.vendor_name || 'Supplier'} • ${(p.purchase_date || p.created_at || '').split('T')[0]}`}
              status={isFullyPaid ? 'Payment Done' : (paid > 0 ? 'Partial' : 'Pending')}
              statusColor={isFullyPaid ? '#10b981' : (paid > 0 ? '#3b82f6' : '#f59e0b')}
              onEdit={() => { setEditTransactionData(p); setCurrentView('create_purchase'); }}
              action={
                <div style={{ display: 'flex', gap: '0.4rem', width: '100%', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  {printSinglePurchase && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); printSinglePurchase(p); }} 
                      style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '5px 10px', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700 }}
                    >
                      <Printer size={13} /> Print PO
                    </button>
                  )}
                  {!isFullyPaid && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleOpenPayDue(p); }} 
                      style={{ background: '#3b82f6', border: 'none', borderRadius: '6px', padding: '5px 10px', color: 'white', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 2px 4px rgba(59,130,246,0.2)' }}
                    >
                      <IndianRupee size={13} /> Pay Due
                    </button>
                  )}
                </div>
              }
              details={[
                { label: 'Total Amount', value: `₹${grandTotal.toLocaleString('en-IN')}` },
                { label: 'Paid Amount', value: `₹${paid.toLocaleString('en-IN')}`, color: '#10b981' },
                { label: 'Due Balance', value: `₹${due.toLocaleString('en-IN')}`, color: due > 0 ? '#ef4444' : '#10b981' },
                { label: 'Delivery Status', value: p.order_status || 'Pending', color: p.order_status === 'Delivered' ? '#10b981' : '#f59e0b' }
              ]}
            />
          );
        })}
      </div>

      {filteredPurchases.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No purchase orders found matching your criteria.
        </div>
      )}

      {payingPurchase && (
        <PaymentDialog
          isOpen={!!payingPurchase}
          onClose={() => setPayingPurchase(null)}
          title={`Record Payment — Purchase ${payingPurchase.purchase_id}`}
          invoiceId={payingPurchase.purchase_id}
          partyName={payingPurchase.supplier_name || payingPurchase.vendor_name}
          dueAmount={payingPurchase.calculatedDue}
          onConfirm={handleConfirmPayment}
          isLoading={isProcessingPay}
        />
      )}
    </div>
  );
};

export default PurchaseModule;
