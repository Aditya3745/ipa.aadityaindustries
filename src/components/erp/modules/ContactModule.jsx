import React, { useState, useMemo } from 'react';
import { PhoneCall, Search, User, Briefcase, ArrowLeft, FileText, Activity, CreditCard, MessageSquare, Plus, AlertCircle, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from 'lucide-react';
import SettleDuesModal from '../../SettleDuesModal';
import { cardStyle, inputStyle } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const ContactModule = ({
  suppliers = [],
  customers = [],
  sales = [],
  purchases = [],
  transactions = [],
  onRefresh,
  setModalConfig
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'customer' | 'supplier' | 'dues'
  const [selectedContact, setSelectedContact] = useState(null);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);

  // Combine and format contacts with balances
  const contacts = useMemo(() => {
    const formattedSuppliers = suppliers.map(s => {
      const suppPurchases = purchases.filter(p => p.supplier_id === (s.supplier_id || s.id) || p.supplier_name === (s.supp_comp_name || s.vendor_name || s.name));
      const suppBilled = suppPurchases.reduce((sum, p) => sum + (Number(p.grand_total) || 0), 0);
      const suppPaid = suppPurchases.reduce((sum, p) => sum + (Number(p.paid_amount) || 0), 0);
      const calculatedBalance = Math.max(0, suppBilled - suppPaid);
      const rawBalance = Number(s.supplier_balance ?? s.balance ?? s.opening_balance ?? calculatedBalance);

      return {
        id: `sup_${s.supplier_id || s.id}`,
        rawId: s.supplier_id || s.id,
        name: s.supp_comp_name || s.vendor_name || s.name || 'Unknown Supplier',
        contactPerson: s.supp_comp_person || s.contact_person || '',
        type: 'Supplier',
        mobile: (s.supp_comp_no || s.supp_comp_person_no || s.phone || s.mobile || '').toString().trim(),
        balance: rawBalance,
        gst: s.gstin || s.gst || '',
        address: s.address || s.city || '',
        icon: <Briefcase size={20} color="#3b82f6" />
      };
    });

    const formattedCustomers = customers.map(c => {
      const custSales = sales.filter(s => s.customer_id === (c.customer_id || c.id) || s.customer_name === (c.cust_comp_name || c.customer_name || c.name));
      const custBilled = custSales.reduce((sum, s) => sum + (Number(s.grand_total) || 0), 0);
      const custPaid = custSales.reduce((sum, s) => sum + (Number(s.paid_amount) || 0), 0);
      const calculatedBalance = Math.max(0, custBilled - custPaid);
      const rawBalance = Number(c.customer_balance ?? c.balance ?? c.outstanding_balance ?? calculatedBalance);

      return {
        id: `cust_${c.customer_id || c.id}`,
        rawId: c.customer_id || c.id,
        name: c.cust_comp_name || c.customer_name || c.name || 'Unknown Customer',
        contactPerson: c.cust_comp_person || c.contact_person || '',
        type: 'Customer',
        mobile: (c.cust_comp_no || c.cust_comp_person_no || c.customer_phone || c.phone || '').toString().trim(),
        balance: rawBalance,
        gst: c.gstin || c.gst || '',
        address: c.address || c.city || '',
        icon: <User size={20} color="#10b981" />
      };
    });

    return [...formattedSuppliers, ...formattedCustomers].sort((a, b) => a.name.localeCompare(b.name));
  }, [suppliers, customers, sales, purchases]);

  // Overall Directory Statistics
  const stats = useMemo(() => {
    let totalCustomerDues = 0;
    let totalSupplierPayables = 0;
    let customerCount = 0;
    let supplierCount = 0;

    contacts.forEach(c => {
      if (c.type === 'Customer') {
        customerCount++;
        totalCustomerDues += Math.max(0, c.balance);
      } else {
        supplierCount++;
        totalSupplierPayables += Math.max(0, c.balance);
      }
    });

    return { totalCustomerDues, totalSupplierPayables, customerCount, supplierCount, totalCount: contacts.length };
  }, [contacts]);

  // Filter contacts
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = contact.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (contact.mobile && contact.mobile.includes(searchTerm)) ||
                          (contact.contactPerson && contact.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (filterType === 'customer') return matchesSearch && contact.type === 'Customer';
    if (filterType === 'supplier') return matchesSearch && contact.type === 'Supplier';
    if (filterType === 'dues') return matchesSearch && contact.balance > 0;
    return matchesSearch;
  });

  // Open WhatsApp Helper
  const handleWhatsAppChat = (phone, text = '') => {
    if (!phone) {
      toast.error('No phone number available for WhatsApp');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const url = `https://wa.me/91${cleanPhone}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    window.open(url, '_blank');
  };

  // Detailed Ledger View when contact is selected
  if (selectedContact) {
    const isSupplier = selectedContact.type === 'Supplier';
    let totalBilled = 0;
    let history = [];

    if (isSupplier) {
      const contactPurchases = purchases.filter(p => p.supplier_id === selectedContact.rawId || p.supplier_name === selectedContact.name);
      totalBilled = contactPurchases.reduce((sum, p) => sum + (Number(p.grand_total) || 0), 0);
      history = [
        ...contactPurchases.map(p => ({
          date: p.purchase_date || p.created_at,
          title: `Purchase Order: ${p.purchase_id}`,
          amount: p.grand_total,
          paid: p.paid_amount || 0,
          due: p.due_amount || 0,
          type: 'invoice'
        })),
        ...transactions.filter(t => 
          (t.reference_table === 'purchases' && contactPurchases.some(cp => cp.purchase_id === t.reference_id)) ||
          contactPurchases.some(cp => t.description?.includes(cp.purchase_id)) ||
          (selectedContact.name && t.description?.toLowerCase().includes(selectedContact.name.toLowerCase())) ||
          t.reference_id === selectedContact.rawId
        ).map(t => ({
          date: t.payment_date || t.transaction_date || t.created_at,
          title: t.description || 'Payment to Supplier',
          amount: t.amount,
          type: 'payment',
          method: t.account_type || t.payment_method
        }))
      ];
    } else {
      const contactSales = sales.filter(s => s.customer_id === selectedContact.rawId || s.customer_name === selectedContact.name);
      totalBilled = contactSales.reduce((sum, s) => sum + (Number(s.grand_total) || 0), 0);
      history = [
        ...contactSales.map(s => ({
          date: s.sale_date || s.created_at,
          title: `Sale Invoice: ${s.sale_id || s.id}`,
          amount: s.grand_total,
          paid: s.paid_amount || 0,
          due: s.due_amount || 0,
          type: 'invoice'
        })),
        ...transactions.filter(t => 
          (t.reference_table === 'sales' && contactSales.some(cs => (cs.sale_id || cs.id) === t.reference_id)) ||
          contactSales.some(cs => t.description?.includes(cs.sale_id || cs.id)) ||
          (selectedContact.name && t.description?.toLowerCase().includes(selectedContact.name.toLowerCase())) ||
          t.reference_id === selectedContact.rawId
        ).map(t => ({
          date: t.payment_date || t.transaction_date || t.created_at,
          title: t.description || 'Payment Received',
          amount: t.amount,
          type: 'payment',
          method: t.account_type || t.payment_method
        }))
      ];
    }

    history.sort((a, b) => new Date(b.date) - new Date(a.date));
    const currentDues = selectedContact.balance || 0;
    const totalReceived = Math.max(0, totalBilled - currentDues);

    // Dues Reminder Message
    const reminderMessage = `Namaste ${selectedContact.name} ji 🙏\n` +
      `Aaditya Industries se reminder:\n` +
      `Aapka outstanding balance *₹${currentDues.toLocaleString('en-IN')}* hai.\n` +
      `Kripya jald se jald payment clear karein.\n` +
      `Dhanyawad! 😊\n` +
      `*Aaditya Industries*`;

    return (
      <div style={cardStyle}>
        <button
          onClick={() => setSelectedContact(null)}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', padding: 0, fontWeight: 600, fontSize: '0.9rem' }}
        >
          <ArrowLeft size={18} /> Back to Contacts Directory
        </button>
        
        {/* Contact Profile Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '0.85rem', backgroundColor: isSupplier ? '#eff6ff' : '#ecfdf5', borderRadius: '12px' }}>
              {selectedContact.icon}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#0f172a', fontWeight: 800 }}>{selectedContact.name}</h2>
                <span style={{ fontSize: '0.725rem', padding: '2px 8px', borderRadius: '6px', fontWeight: 700, backgroundColor: isSupplier ? '#dbeafe' : '#d1fae5', color: isSupplier ? '#1d4ed8' : '#047857' }}>
                  {selectedContact.type}
                </span>
              </div>

              {selectedContact.contactPerson && (
                <p style={{ margin: '0.2rem 0 0 0', color: '#475569', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <User size={13} /> {selectedContact.contactPerson}
                </p>
              )}
              {selectedContact.mobile && (
                <p style={{ margin: '0.2rem 0 0 0', color: '#64748b', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <PhoneCall size={13} /> {selectedContact.mobile}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {selectedContact.mobile && (
              <>
                <a
                  href={`tel:${selectedContact.mobile}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 0.9rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '0.825rem' }}
                >
                  <PhoneCall size={15} /> Call
                </a>
                <button
                  type="button"
                  onClick={() => handleWhatsAppChat(selectedContact.mobile, reminderMessage)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 0.9rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.825rem' }}
                >
                  <MessageSquare size={15} /> Remind Dues (WhatsApp)
                </button>
              </>
            )}

            <button 
              onClick={() => setIsSettleModalOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1rem', backgroundColor: '#0f6e56', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.825rem', boxShadow: '0 2px 6px rgba(15,110,86,0.2)' }}
            >
              <CreditCard size={15} /> {isSupplier ? 'Settle Supplier Dues' : 'Settle Customer Dues'}
            </button>
          </div>
        </div>

        {/* Financial Metrics Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          <div style={{ backgroundColor: '#f8fafc', padding: '1.1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <span style={{ margin: 0, color: '#64748b', fontSize: '0.775rem', display: 'block', fontWeight: 600 }}>
              Total {isSupplier ? 'Purchased' : 'Billed'}
            </span>
            <strong style={{ fontSize: '1.4rem', color: '#0f172a', marginTop: '0.2rem', display: 'block' }}>
              ₹{totalBilled.toLocaleString('en-IN')}
            </strong>
          </div>

          <div style={{ backgroundColor: '#f0fdf4', padding: '1.1rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
            <span style={{ margin: 0, color: '#166534', fontSize: '0.775rem', display: 'block', fontWeight: 600 }}>
              Total {isSupplier ? 'Paid' : 'Received'}
            </span>
            <strong style={{ fontSize: '1.4rem', color: '#15803d', marginTop: '0.2rem', display: 'block' }}>
              ₹{totalReceived.toLocaleString('en-IN')}
            </strong>
          </div>

          <div style={{ backgroundColor: currentDues > 0 ? '#fef2f2' : '#f8fafc', padding: '1.1rem', borderRadius: '10px', border: `1px solid ${currentDues > 0 ? '#fecaca' : '#e2e8f0'}` }}>
            <span style={{ margin: 0, color: currentDues > 0 ? '#991b1b' : '#64748b', fontSize: '0.775rem', display: 'block', fontWeight: 600 }}>
              {isSupplier ? 'Payable Dues to Supplier' : 'Outstanding Receivable Dues'}
            </span>
            <strong style={{ fontSize: '1.4rem', color: currentDues > 0 ? '#dc2626' : '#10b981', marginTop: '0.2rem', display: 'block' }}>
              ₹{currentDues.toLocaleString('en-IN')}
            </strong>
          </div>
        </div>

        {/* Transaction History Section */}
        <h3 style={{ fontSize: '1rem', color: '#0f172a', fontWeight: 700, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.6rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Activity size={18} color="#0f6e56" /> Statement & Transaction History
        </h3>
        
        {history.length > 0 ? (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {history.map((h, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: 'white', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ padding: '0.5rem', backgroundColor: h.type === 'invoice' ? '#eff6ff' : '#f0fdf4', borderRadius: '8px' }}>
                    {h.type === 'invoice' ? <FileText size={18} color="#3b82f6" /> : <Activity size={18} color="#10b981" />}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', color: '#0f172a', fontSize: '0.9rem' }}>{h.title}</p>
                    <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.775rem', color: '#64748b' }}>
                      {h.date ? new Date(h.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'} {h.method ? `• via ${h.method}` : ''}
                    </p>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '0.95rem', color: h.type === 'invoice' ? '#0f172a' : (isSupplier ? '#dc2626' : '#166534') }}>
                    {h.type === 'payment' ? (isSupplier ? '-' : '+') : ''}₹{Number(h.amount || 0).toLocaleString('en-IN')}
                  </strong>
                  {h.type === 'invoice' && h.due > 0 && (
                    <span style={{ fontSize: '0.725rem', color: '#dc2626', display: 'block', fontWeight: 600 }}>
                      Due: ₹{Number(h.due).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '2.5rem', border: '1px dashed #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
            No transaction history recorded for this contact.
          </div>
        )}

        {/* Multi-invoice settlement modal */}
        {isSettleModalOpen && (
          <SettleDuesModal
            isOpen={isSettleModalOpen}
            onClose={() => setIsSettleModalOpen(false)}
            contact={selectedContact}
            sales={sales}
            purchases={purchases}
            onSuccess={() => {
              if (onRefresh) onRefresh();
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Quick Add Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', color: '#0f172a', margin: 0, fontWeight: 800 }}>Contacts Directory</h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Manage all customers, suppliers, call numbers, outstanding balances, and settlements.
          </p>
        </div>

        {setModalConfig && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setModalConfig({ isOpen: true, type: 'customer' })}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.85rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(16,185,129,0.2)' }}
            >
              <Plus size={15} /> Add Customer
            </button>
            <button
              type="button"
              onClick={() => setModalConfig({ isOpen: true, type: 'supplier' })}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.85rem', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(59,130,246,0.2)' }}
            >
              <Plus size={15} /> Add Supplier
            </button>
          </div>
        )}
      </div>

      {/* Directory Summary Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Customers</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{stats.customerCount}</strong>
          <span style={{ fontSize: '0.725rem', color: '#dc2626', fontWeight: 600 }}>
            Dues: ₹{stats.totalCustomerDues.toLocaleString('en-IN')} (Dr)
          </span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Suppliers</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{stats.supplierCount}</strong>
          <span style={{ fontSize: '0.725rem', color: '#d97706', fontWeight: 600 }}>
            Payables: ₹{stats.totalSupplierPayables.toLocaleString('en-IN')} (Cr)
          </span>
        </div>
      </div>

      {/* Search and Filter Row */}
      <div style={{ ...cardStyle, padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search contact name, person, or phone number..." 
              style={{ ...inputStyle, paddingLeft: '2.25rem' }} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.25rem', background: '#f1f5f9', padding: '3px', borderRadius: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setFilterType('all')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterType === 'all' ? 'white' : 'none', color: filterType === 'all' ? '#0f172a' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              All ({contacts.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('customer')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterType === 'customer' ? 'white' : 'none', color: filterType === 'customer' ? '#047857' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              Customers ({stats.customerCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('supplier')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterType === 'supplier' ? 'white' : 'none', color: filterType === 'supplier' ? '#1d4ed8' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              Suppliers ({stats.supplierCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('dues')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterType === 'dues' ? '#fef2f2' : 'none', color: filterType === 'dues' ? '#dc2626' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ⚠️ Dues Pending Only
            </button>
          </div>
        </div>
      </div>

      {/* Contacts Cards List */}
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {filteredContacts.length > 0 ? (
          filteredContacts.map(contact => {
            const isCustomer = contact.type === 'Customer';
            const hasBalance = contact.balance > 0;

            return (
              <div
                key={contact.id}
                onClick={() => setSelectedContact(contact)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.9rem 1.1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'white';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
              >
                {/* Left info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ padding: '0.6rem', backgroundColor: isCustomer ? '#ecfdf5' : '#eff6ff', borderRadius: '10px' }}>
                    {contact.icon}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '0.975rem', color: '#0f172a', fontWeight: 700 }}>{contact.name}</h3>
                      <span style={{ 
                        fontSize: '0.675rem', 
                        padding: '1px 6px', 
                        borderRadius: '4px', 
                        backgroundColor: isCustomer ? '#d1fae5' : '#dbeafe', 
                        color: isCustomer ? '#047857' : '#1d4ed8',
                        fontWeight: 700
                      }}>
                        {contact.type}
                      </span>
                    </div>

                    {contact.contactPerson && (
                      <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.8rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <User size={12} /> {contact.contactPerson}
                      </p>
                    )}

                    <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.775rem' }}>
                      <span style={{ color: '#64748b' }}>{contact.mobile || 'No number'}</span>
                      {hasBalance ? (
                        <span style={{ fontWeight: 700, color: isCustomer ? '#dc2626' : '#d97706', backgroundColor: isCustomer ? '#fef2f2' : '#fffbeb', padding: '1px 6px', borderRadius: '4px', border: `1px solid ${isCustomer ? '#fecaca' : '#fef3c7'}` }}>
                          Bal: ₹{contact.balance.toLocaleString('en-IN')} ({isCustomer ? 'Dr' : 'Cr'})
                        </span>
                      ) : (
                        <span style={{ color: '#10b981', fontWeight: 600 }}>
                          Bal: ₹0 (Settled)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                  {contact.mobile ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppChat(contact.mobile)}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: '36px', height: '36px', backgroundColor: '#ecfdf5', color: '#10b981',
                          border: '1px solid #a7f3d0', borderRadius: '8px', cursor: 'pointer'
                        }}
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare size={17} />
                      </button>
                      <a 
                        href={`tel:${contact.mobile}`}
                        style={{ 
                          display: 'flex', alignItems: 'center', gap: '0.35rem', 
                          padding: '0.45rem 0.8rem', backgroundColor: '#10b981', color: 'white', 
                          borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '0.8rem',
                          boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
                        }}
                      >
                        <PhoneCall size={14} /> Call
                      </a>
                    </>
                  ) : (
                    <button disabled style={{ padding: '0.45rem 0.75rem', backgroundColor: '#f1f5f9', color: '#94a3b8', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.775rem', cursor: 'not-allowed' }}>
                      No Number
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
            No contacts found matching your criteria.
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactModule;
