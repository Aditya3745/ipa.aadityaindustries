import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../supabase';
import { Plus, Users, Printer, Search, PhoneCall, MessageSquare, Briefcase, FileText } from 'lucide-react';
import ModalWrapper from '../../ModalWrapper';
import FormActions from '../../FormActions';
import { generateId, peekNextId } from '../../../utils/sequenceManager';
import { cardStyle, inputStyle, labelStyle, gridStyle3 } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

export const SupplierModule = ({ suppliers = [], setModalConfig, printSuppliersTable }) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Directory Stats
  const stats = useMemo(() => {
    let totalPayables = 0;
    let duesSupplierCount = 0;

    suppliers.forEach(s => {
      const bal = Math.max(0, Number(s.supplier_balance || s.balance || s.opening_balance || 0));
      totalPayables += bal;
      if (bal > 0) duesSupplierCount++;
    });

    return { totalPayables, duesSupplierCount, totalSuppliers: suppliers.length };
  }, [suppliers]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => {
      const nameMatch = (s.supp_comp_name || s.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (s.supp_comp_person || s.contact_person || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (s.supp_comp_no || s.supp_comp_person_no || s.phone || '').includes(searchTerm) ||
                        (s.supp_gst_no || s.gstin || '').toLowerCase().includes(searchTerm.toLowerCase());
      return nameMatch;
    });
  }, [suppliers, searchTerm]);

  const handleWhatsAppChat = (phone, suppName) => {
    if (!phone) {
      toast.error("No phone number available");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const text = `Namaste ${suppName || 'Supplier'} ji 🙏\nAaditya Industries ki taraf se raw material purchase query / payment status check.\nDhanyawad! 😊`;
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Briefcase size={22} color="#3b82f6" /> Supplier Directory
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Manage raw material vendors, company phone numbers, GSTIN, and payable balances.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {printSuppliersTable && (
            <button
              onClick={printSuppliersTable}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
              title="Print Supplier Directory Table"
            >
              <Printer size={16} /> Print Table
            </button>
          )}
          <button
            onClick={() => setModalConfig({ isOpen: true, type: 'supplier' })}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(59,130,246,0.2)' }}
          >
            <Plus size={16} /> Add Supplier
          </button>
        </div>
      </div>

      {/* Directory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Vendors/Suppliers</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{stats.totalSuppliers}</strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>Active Directory</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Outstanding Payables</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#d97706' }}>
            ₹{stats.totalPayables.toLocaleString('en-IN')} (Cr)
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#d97706', fontWeight: 600 }}>
            {stats.duesSupplierCount} vendors with pending balance
          </span>
        </div>
      </div>

      {/* Search Input */}
      <div style={{ ...cardStyle, padding: '0.85rem 1rem' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            placeholder="Search supplier by company name, contact person, phone, or GST..." 
            style={{ ...inputStyle, paddingLeft: '2.25rem', marginBottom: 0 }} 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {/* Suppliers Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
        {filteredSuppliers.map((s, idx) => {
          const phone = s.supp_comp_no || s.supp_comp_person_no || s.phone || '';
          const balance = Number(s.supplier_balance || s.balance || s.opening_balance || 0);

          return (
            <div
              key={s.supplier_id || idx}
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
                    <span style={{ fontSize: '0.675rem', fontWeight: 700, color: '#3b82f6', backgroundColor: '#eff6ff', padding: '1px 6px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.2rem' }}>
                      {s.supplier_id || 'SUPPLIER'}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{s.supp_comp_name}</h3>
                  </div>
                  <button
                    onClick={() => setModalConfig({ isOpen: true, type: 'supplier', editData: s })}
                    style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '0.3rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', color: '#475569' }}
                  >
                    Edit
                  </button>
                </div>

                {s.supp_comp_person && (
                  <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.825rem', color: '#475569', fontWeight: 600 }}>
                    👤 Contact: {s.supp_comp_person}
                  </p>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.78rem', color: '#64748b' }}>
                  {phone && <div>📞 Phone: <strong>{phone}</strong></div>}
                  {s.supp_gst_no && <div>📄 GSTIN: <strong>{s.supp_gst_no}</strong></div>}
                  {s.supp_address && <div>📍 Address: {s.supp_address}</div>}
                </div>
              </div>

              {/* Balance & Action Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid #f1f5f9' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Payable Balance:</span>
                  <strong style={{ fontSize: '1.05rem', color: balance > 0 ? '#d97706' : '#10b981' }}>
                    ₹{balance.toLocaleString('en-IN')} {balance > 0 ? '(Cr)' : ''}
                  </strong>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {phone ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppChat(phone, s.supp_comp_name)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', backgroundColor: '#ecfdf5', color: '#10b981', border: '1px solid #a7f3d0', borderRadius: '8px', cursor: 'pointer' }}
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare size={16} />
                      </button>
                      <a
                        href={`tel:${phone}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.75rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '0.775rem' }}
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

      {filteredSuppliers.length === 0 && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: 'white' }}>
          No suppliers found matching your criteria.
        </div>
      )}
    </div>
  );
};

export const SupplierModal = ({ onClose, editData, onSuccess }) => {
  const [formData, setFormData] = useState(editData || { 
    supp_comp_name: '', 
    supp_comp_no: '', 
    supp_email: '', 
    supp_address: '',
    supp_gst_no: '',
    supp_comp_person: '',
    supp_comp_person_no: '',
    supplier_balance: 0
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [supplierIdPreview, setSupplierIdPreview] = useState('AIND/SUP/...');

  useEffect(() => {
    if (editData) {
      setSupplierIdPreview(editData.supplier_id);
    } else {
      peekNextId('SUP_ID', 'AIND/SUP/').then(setSupplierIdPreview);
    }
  }, [editData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (editData) {
        const { error } = await supabase.from('suppliers').update(formData).eq('supplier_id', editData.supplier_id);
        if (error) throw error;
        toast.success("Supplier updated successfully!");
      } else {
        const supplierId = await generateId('SUP_ID', 'AIND/SUP/');
        const { error } = await supabase.from('suppliers').insert([{ 
          supplier_id: supplierId, 
          ...formData
        }]);
        if (error) throw error;
        toast.success("Supplier added successfully!");
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) { 
      console.error(err); 
      toast.error(`Failed to ${editData ? 'update' : 'add'} supplier: ` + (err.message || '')); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  return (
    <ModalWrapper title={editData ? '✏️ Edit Supplier Details' : '✨ Add New Supplier'} onClose={onClose} maxWidth="800px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Row 1 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Supplier ID (Auto):</label>
            <input type="text" style={{ ...inputStyle, backgroundColor: '#f8fafc', color: '#64748b', fontWeight: 700 }} value={supplierIdPreview} disabled />
          </div>
          <div>
            <label style={labelStyle}>Supplier Name *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="e.g. Century Plywood Pvt Ltd"
              value={formData.supp_comp_name}
              onChange={e => setFormData({ ...formData, supp_comp_name: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Company Phone *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              placeholder="10-digit mobile / phone"
              value={formData.supp_comp_no}
              onChange={e => setFormData({ ...formData, supp_comp_no: e.target.value })}
            />
          </div>
        </div>

        {/* Row 2 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Email ID:</label>
            <input
              type="email"
              style={inputStyle}
              placeholder="vendor@company.com"
              value={formData.supp_email || ''}
              onChange={e => setFormData({ ...formData, supp_email: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Address / City:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. Industrial Area, Jaipur"
              value={formData.supp_address || ''}
              onChange={e => setFormData({ ...formData, supp_address: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>GSTIN Number:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="08AAAAA0000A1Z5"
              value={formData.supp_gst_no || ''}
              onChange={e => setFormData({ ...formData, supp_gst_no: e.target.value })}
            />
          </div>
        </div>

        {/* Row 3 */}
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Contact Person Name:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. Suresh Sharma"
              value={formData.supp_comp_person || ''}
              onChange={e => setFormData({ ...formData, supp_comp_person: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Contact Person Phone:</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="Mobile number"
              value={formData.supp_comp_person_no || ''}
              onChange={e => setFormData({ ...formData, supp_comp_person_no: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Opening / Current Balance (₹):</label>
            <input
              type="number"
              step="0.01"
              style={{ ...inputStyle, fontWeight: 700, color: '#d97706' }}
              value={formData.supplier_balance || 0}
              onChange={e => setFormData({ ...formData, supplier_balance: Number(e.target.value) })}
            />
          </div>
        </div>

        <FormActions
          onClose={onClose}
          isSubmitting={isSubmitting}
          label={editData ? 'Update Supplier' : 'Save Supplier'}
        />
      </form>
    </ModalWrapper>
  );
};

export default SupplierModule;
