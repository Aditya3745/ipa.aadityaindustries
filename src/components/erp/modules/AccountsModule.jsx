import React, { useState, useMemo, useEffect } from 'react';
import { Plus, ReceiptIndianRupee, Search, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, Calendar, Tag } from 'lucide-react';
import DataCard from '../../DataCard';
import ModalWrapper from '../../ModalWrapper';
import FormActions from '../../FormActions';
import { peekNextId } from '../../../utils/sequenceManager';
import { logTransaction } from '../../../utils/transactionLogger';
import { cardStyle, inputStyle, labelStyle, gridStyle3 } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const AccountsModule = ({ transactions = [], setModalConfig, onRefresh }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All'); // 'All' | 'Income' | 'Expense'

  // Metric calculations
  const metrics = useMemo(() => {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
      const amt = Number(t.amount || 0);
      if (t.transaction_type === 'Income') {
        income += amt;
      } else if (t.transaction_type === 'Expense') {
        expense += amt;
      }
    });

    return {
      totalIncome: income,
      totalExpense: expense,
      netFlow: income - expense
    };
  }, [transactions]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchType = filterType === 'All' || t.transaction_type === filterType;
      const query = searchQuery.toLowerCase().trim();
      const matchQuery = !query ||
        (t.transaction_id || '').toLowerCase().includes(query) ||
        (t.description || '').toLowerCase().includes(query) ||
        (t.reference_id || '').toLowerCase().includes(query) ||
        (t.payment_method || t.account_type || '').toLowerCase().includes(query) ||
        (t.amount || '').toString().includes(query);

      return matchType && matchQuery;
    });
  }, [transactions, filterType, searchQuery]);

  return (
    <div style={cardStyle}>
      {/* Module Title & Add Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '800', margin: 0, color: '#0f172a' }}>Accounts & Cashflow</h2>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Track income, operating expenses & ledger entries</span>
        </div>
        
        <button
          onClick={() => setModalConfig({ isOpen: true, type: 'transaction' })}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '0.9rem',
            boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)'
          }}
        >
          <Plus size={18} /> Add Income / Expense
        </button>
      </div>

      {/* Metrics Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ backgroundColor: '#f0fdf4', borderRadius: '12px', padding: '1rem 1.25rem', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#166534', textTransform: 'uppercase' }}>Total Income</span>
            <div style={{ fontSize: '1.35rem', fontWeight: '900', color: '#15803d', marginTop: '2px' }}>
              ₹{metrics.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
            <TrendingUp size={22} />
          </div>
        </div>

        <div style={{ backgroundColor: '#fef2f2', borderRadius: '12px', padding: '1rem 1.25rem', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#991b1b', textTransform: 'uppercase' }}>Total Expense</span>
            <div style={{ fontSize: '1.35rem', fontWeight: '900', color: '#b91c1c', marginTop: '2px' }}>
              ₹{metrics.totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626' }}>
            <TrendingDown size={22} />
          </div>
        </div>

        <div style={{ backgroundColor: metrics.netFlow >= 0 ? '#f0f9ff' : '#fffbeb', borderRadius: '12px', padding: '1rem 1.25rem', border: `1px solid ${metrics.netFlow >= 0 ? '#bae6fd' : '#fde68a'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: metrics.netFlow >= 0 ? '#0369a1' : '#b45309', textTransform: 'uppercase' }}>Net Cash Flow</span>
            <div style={{ fontSize: '1.35rem', fontWeight: '900', color: metrics.netFlow >= 0 ? '#0284c7' : '#d97706', marginTop: '2px' }}>
              ₹{metrics.netFlow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: metrics.netFlow >= 0 ? '#e0f2fe' : '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: metrics.netFlow >= 0 ? '#0284c7' : '#d97706' }}>
            <Wallet size={22} />
          </div>
        </div>
      </div>

      {/* Search & Type Filter Tabs */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '400px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search description, ID, ref or mode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem 0.6rem 2.2rem',
              borderRadius: '20px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              outline: 'none'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '20px' }}>
          {['All', 'Income', 'Expense'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilterType(tab)}
              style={{
                padding: '0.4rem 1rem',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: filterType === tab ? 'white' : 'transparent',
                color: filterType === tab ? '#0f172a' : '#64748b',
                fontWeight: filterType === tab ? 'bold' : '500',
                fontSize: '0.8rem',
                cursor: 'pointer',
                boxShadow: filterType === tab ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              {tab === 'Income' ? '📈 Income' : tab === 'Expense' ? '📉 Expense' : '📋 All Transactions'}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.25rem' }}>
        {filteredTransactions.map((t, idx) => {
          const isIncome = t.transaction_type === 'Income';
          return (
            <DataCard
              key={t.transaction_id || idx}
              index={idx}
              icon={isIncome ? ArrowUpRight : ArrowDownRight}
              iconColor={isIncome ? '#10b981' : '#ef4444'}
              title={t.description || t.reference_id || 'Transaction Record'}
              subtitle={`${t.transaction_id || 'TXN'} | ${(t.payment_date || t.transaction_date || t.created_at || '').split('T')[0]}`}
              status={isIncome ? '+ Income' : '- Expense'}
              statusColor={isIncome ? '#10b981' : '#ef4444'}
              details={[
                { label: 'Amount', value: `₹${Number(t.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, color: isIncome ? '#10b981' : '#ef4444' },
                { label: 'Payment Mode', value: t.account_type || t.payment_method || 'Cash' },
                { label: 'Reference', value: t.reference_id ? `${t.reference_table || 'Ref'}: ${t.reference_id}` : 'Direct Entry' }
              ]}
            />
          );
        })}
      </div>

      {filteredTransactions.length === 0 && (
        <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1', marginTop: '1rem' }}>
          No transaction records matching your filters.
        </div>
      )}
    </div>
  );
};

export const TransactionModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    transaction_type: 'Income',
    amount: '',
    description: '',
    account_type: 'Cash',
    payment_date: new Date().toISOString().split('T')[0]
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnIdPreview, setTxnIdPreview] = useState('AIND/TRNS/...');

  useEffect(() => {
    peekNextId('TRANS_ID', 'AIND/TRNS/').then(setTxnIdPreview);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(formData.amount);
    if (!amount || amount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }
    setIsSubmitting(true);

    try {
      const success = await logTransaction(
        formData.transaction_type,
        amount,
        formData.description || 'Manual entry',
        formData.account_type,
        null,
        null,
        formData.payment_date
      );

      if (!success) throw new Error("Failed to write transaction row");

      toast.success("Transaction recorded successfully!"); 
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) { 
      console.error(err); 
      toast.error("Failed to record transaction: " + (err.message || '')); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  return (
    <ModalWrapper title="Record New Transaction" onClose={onClose} maxWidth="650px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Type Selector Pills */}
        <div>
          <label style={labelStyle}>Transaction Type *</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, transaction_type: 'Income' })}
              style={{
                padding: '0.75rem',
                borderRadius: '10px',
                border: formData.transaction_type === 'Income' ? '2px solid #10b981' : '1px solid #cbd5e1',
                backgroundColor: formData.transaction_type === 'Income' ? '#f0fdf4' : 'white',
                color: formData.transaction_type === 'Income' ? '#15803d' : '#475569',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem'
              }}
            >
              <TrendingUp size={18} /> Income (Money In)
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, transaction_type: 'Expense' })}
              style={{
                padding: '0.75rem',
                borderRadius: '10px',
                border: formData.transaction_type === 'Expense' ? '2px solid #ef4444' : '1px solid #cbd5e1',
                backgroundColor: formData.transaction_type === 'Expense' ? '#fef2f2' : 'white',
                color: formData.transaction_type === 'Expense' ? '#b91c1c' : '#475569',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem'
              }}
            >
              <TrendingDown size={18} /> Expense (Money Out)
            </button>
          </div>
        </div>

        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Txn ID (Auto):</label>
            <input type="text" style={{ ...inputStyle, backgroundColor: '#f8fafc', color: '#64748b' }} value={txnIdPreview} disabled />
          </div>
          <div>
            <label style={labelStyle}>Amount (₹) *</label>
            <input
              type="number"
              step="0.01"
              style={{ ...inputStyle, fontWeight: 'bold', fontSize: '1rem' }}
              required
              min="0.01"
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
              placeholder="0.00"
            />
          </div>
          <div>
            <label style={labelStyle}>Payment Mode</label>
            <select
              style={inputStyle}
              value={formData.account_type}
              onChange={e => setFormData({ ...formData, account_type: e.target.value })}
            >
              <option value="Cash">Cash</option>
              <option value="Bank">Bank Account</option>
              <option value="UPI">UPI / Online</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Transaction Date</label>
            <input
              type="date"
              style={inputStyle}
              value={formData.payment_date}
              onChange={e => setFormData({ ...formData, payment_date: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Description / Remarks</label>
            <input
              type="text"
              style={inputStyle}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g. Factory Electricity Bill, Office Rent, Spare part purchase..."
            />
          </div>
        </div>

        <FormActions onClose={onClose} isSubmitting={isSubmitting} label="Record Transaction" />
      </form>
    </ModalWrapper>
  );
};

export default AccountsModule;

