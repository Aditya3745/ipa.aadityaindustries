import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../supabase';
import { Plus, Printer, Users, Search, PhoneCall, MessageSquare, CreditCard } from 'lucide-react';
import ModalWrapper from '../../ModalWrapper';
import FormActions from '../../FormActions';
import { generateId, peekNextId } from '../../../utils/sequenceManager';
import { cardStyle, inputStyle, labelStyle, gridStyle3 } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const CustomerModule = ({ customers = [], setModalConfig, printCustomersTable }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'dues'

  // Directory Stats
  const stats = useMemo(() => {
    let totalReceivables = 0;
    let duesCustomerCount = 0;

    customers.forEach(c => {
      const bal = Math.max(0, Number(c.customer_balance || c.balance || c.outstanding_balance || 0));
      totalReceivables += bal;
      if (bal > 0) duesCustomerCount++;
    });

    return { totalReceivables, duesCustomerCount, totalCustomers: customers.length };
  }, [customers]);

  // Filtered Customers
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const nameMatch = (c.cust_comp_name || c.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (c.cust_comp_person || c.contact_person || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (c.cust_comp_person_no || c.cust_comp_no || c.phone || '').includes(searchTerm) ||
                        (c.cust_gst_no || c.gstin || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const balance = Number(c.customer_balance || c.balance || c.outstanding_balance || 0);
      if (filterMode === 'dues') return nameMatch && balance > 0;
      return nameMatch;
    });
  }, [customers, searchTerm, filterMode]);

  const handleWhatsAppChat = (phone, custName, balance) => {
    if (!phone) {
      toast.error("No phone number available");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    let text = `Namaste ${custName || 'Customer'} ji 🙏\nAaditya Industries ki taraf se greeting.\nDhanyawad! 😊`;
    if (balance > 0) {
      text = `Namaste ${custName || 'Customer'} ji 🙏\nAaditya Industries se reminder:\nAapka outstanding balance *₹${balance.toLocaleString('en-IN')}* hai.\nKripya payment clear karein. Dhanyawad! 😊`;
    }
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={22} color="#10b981" /> Customer Directory
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Manage client records, phone numbers, GSTIN details, and outstanding receivable balances.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {printCustomersTable && (
            <button
              onClick={printCustomersTable}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
              title="Print Customer Table"
            >
              <Printer size={16} /> Print Table
            </button>
          )}
          <button
            onClick={() => setModalConfig({ isOpen: true, type: 'customer' })}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(16,185,129,0.2)' }}
          >
            <Plus size={16} /> Add Customer
          </button>
        </div>
      </div>

      {/* Directory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Registered Customers</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{stats.totalCustomers}</strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Active Accounts</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Dues Receivable</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#dc2626' }}>
            ₹{stats.totalReceivables.toLocaleString('en-IN')} (Dr)
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#dc2626', fontWeight: 600 }}>
            {stats.duesCustomerCount} clients with pending balance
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
              placeholder="Search customer by name, contact person, phone, or GST..." 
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
              All ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('dues')}
              style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', border: 'none', background: filterMode === 'dues' ? '#fef2f2' : 'none', color: filterMode === 'dues' ? '#dc2626' : '#64748b', fontWeight: 700, fontSize: '0.775rem', cursor: 'pointer' }}
            >
              ⚠️ Dues Pending ({stats.duesCustomerCount})
            </button>
          </div>
        </div>
      </div>
      
      {/* Customers Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredCustomers.map((c, idx) => {
          const phone = c.cust_comp_person_no || c.cust_comp_no || c.phone || '';
          const balance = Number(c.customer_balance || c.balance || c.outstanding_balance || 0);

          return (
            <div
              key={c.customer_id || idx}
              style={{
                backgroundColor: 'white',
                padding: '1.1rem',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.85rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                  <div style={{ flex: 1, paddingRight: '0.5rem' }}>
                    <span style={{ fontSize: '0.675rem', fontWeight: 700, color: '#047857', backgroundColor: '#d1fae5', padding: '1px 6px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.2rem' }}>
                      {c.customer_id || 'CUSTOMER'}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{c.cust_comp_name}</h3>
                  </div>
                  <button
                    onClick={() => setModalConfig({ isOpen: true, type: 'customer', editData: c })}
                    style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '0.3rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', color: '#475569' }}
                  >
                    Edit
                  </button>
                </div>

                {c.cust_comp_person && (
                  <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.825rem', color: '#475569', fontWeight: 600 }}>
                    👤 Contact: {c.cust_comp_person}
                  </p>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.78rem', color: '#64748b' }}>
                  {phone && <div>📞 Phone: <strong>{phone}</strong></div>}
                  {c.cust_email && <div>✉️ Email: {c.cust_email}</div>}
                  {c.cust_gst_no && <div>📄 GSTIN: <strong>{c.cust_gst_no}</strong></div>}
                  {c.cust_address && <div>📍 Address: {c.cust_address}</div>}
                </div>
              </div>

              {/* Balance & Action Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid #f1f5f9' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Balance Due:</span>
                  <strong style={{ fontSize: '1.05rem', color: balance > 0 ? '#dc2626' : '#10b981' }}>
                    ₹{balance.toLocaleString('en-IN')} {balance > 0 ? '(Dr)' : ''}
                  </strong>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {phone ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppChat(phone, c.cust_comp_name, balance)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', backgroundColor: '#ecfdf5', color: '#10b981', border: '1px solid #a7f3d0', borderRadius: '8px', cursor: 'pointer' }}
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare size={16} />
                      </button>
                      <a
                        href={`tel:${phone}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.75rem', backgroundColor: '#10b981', color: 'white', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '0.775rem' }}
                      >
                        <PhoneCall size={13} /> Call
                      </a>
                    </>
                  ) : (
                    <span style={{ fontSize: '0.725rem', color: '#94a3b8' }}>No phone</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCustomers.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No customers found matching your criteria.
        </div>
      )}
    </div>
  );
};

export const CustomerModal = ({ onClose, editData, onSuccess }) => {
  const [formData, setFormData] = useState(editData || { 
    cust_comp_name: '', 
    cust_comp_no: '',
    cust_comp_person_no: '', 
    cust_email: '', 
    cust_address: '', 
    cust_gst_no: '',
    cust_comp_person: '',
    customer_balance: 0
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerIdPreview, setCustomerIdPreview] = useState('AIND/CUST/...');

  useEffect(() => {
    if (editData) {
      setCustomerIdPreview(editData.customer_id);
    } else {
      peekNextId('CUST_ID', 'AIND/CUST/').then(setCustomerIdPreview);
    }
  }, [editData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (editData) {
        const { error } = await supabase.from('customers').update(formData).eq('customer_id', editData.customer_id);
        if (error) throw error;
        toast.success("Customer updated successfully!");
      } else {
        const customerId = await generateId('CUST_ID', 'AIND/CUST/');
        const { error } = await supabase.from('customers').insert([{ 
          customer_id: customerId, 
          ...formData
        }]);
        if (error) throw error;
        toast.success("Customer added successfully!");
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) { 
      console.error(err); 
      toast.error(`Failed to ${editData ? 'update' : 'add'} customer: ` + (err.message || '')); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  return (
    <ModalWrapper title={editData ? '✏️ Edit Customer Details' : '✨ Add New Customer'} onClose={onClose} maxWidth="800px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Row 1 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Customer ID (Auto):</label>
            <input type="text" style={{ ...inputStyle, backgroundColor: '#f8fafc', color: '#64748b', fontWeight: 700 }} value={customerIdPreview} disabled />
          </div>
          <div>
            <label style={labelStyle}>Company / Customer Name *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="e.g. DPS School / Ramesh Kumar"
              value={formData.cust_comp_name}
              onChange={e => setFormData({ ...formData, cust_comp_name: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Company Phone *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="10-digit mobile number"
              value={formData.cust_comp_no}
              onChange={e => setFormData({ ...formData, cust_comp_no: e.target.value })}
            />
          </div>
        </div>

        {/* Row 2 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Contact Person Name:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. Principal / Manager"
              value={formData.cust_comp_person || ''}
              onChange={e => setFormData({ ...formData, cust_comp_person: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Person Mobile Phone *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="Direct mobile number"
              value={formData.cust_comp_person_no || ''}
              onChange={e => setFormData({ ...formData, cust_comp_person_no: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Email ID:</label>
            <input
              type="email"
              style={inputStyle}
              placeholder="customer@email.com"
              value={formData.cust_email || ''}
              onChange={e => setFormData({ ...formData, cust_email: e.target.value })}
            />
          </div>
        </div>

        {/* Row 3 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Address / Location:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="Full address"
              value={formData.cust_address || ''}
              onChange={e => setFormData({ ...formData, cust_address: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>GSTIN No:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="08AAAAA0000A1Z5"
              value={formData.cust_gst_no || ''}
              onChange={e => setFormData({ ...formData, cust_gst_no: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Opening / Outstanding Balance (₹):</label>
            <input
              type="number"
              step="0.01"
              style={{ ...inputStyle, fontWeight: 700, color: '#dc2626' }}
              value={formData.customer_balance || 0}
              onChange={e => setFormData({ ...formData, customer_balance: Number(e.target.value) })}
            />
          </div>
        </div>

        <FormActions
          onClose={onClose}
          isSubmitting={isSubmitting}
          label={editData ? 'Update Customer' : 'Save Customer'}
        />
      </form>
    </ModalWrapper>
  );
};

export default CustomerModule;
