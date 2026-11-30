import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { Trash2, Plus, ArrowLeft } from 'lucide-react';
import { logTransaction } from '../../utils/transactionLogger';
import { generateIndividualInvoicePDF } from '../../utils/pdfGenerator';
import { generateId } from '../../utils/sequenceManager';
import toast from 'react-hot-toast';

const CreateSaleForm = ({ onBack, onSuccess, editData }) => {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  // Selection States
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isManualCustomer, setIsManualCustomer] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualGst, setManualGst] = useState('');
  const [billType, setBillType] = useState('pakka'); // 'pakka' | 'kacha'
  const [kachaCompany, setKachaCompany] = useState('Aaditya Industries'); // 'Aaditya Industries' | 'B.N. Sharma Industries'
  const [cart, setCart] = useState([]);

  // Item Entry State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState(0);

  // Summary State
  const [discount, setDiscount] = useState(0);
  const [transport, setTransport] = useState(0);
  const [advance, setAdvance] = useState(0);
  const [payStatus, setPayStatus] = useState('Pending');
  const [payMethod, setPayMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [address, setAddress] = useState('');
  const [orderStatus, setOrderStatus] = useState('Delivered');
  const [withoutGst, setWithoutGst] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: custData } = await supabase.from('customers').select('*');
    setCustomers(custData || []);

    const { data: prodData } = await supabase.from('products').select('*');
    setProducts(prodData || []);

    if (editData) {
      const cust = custData?.find(c => c.cust_comp_name === editData.customer_name);
      if (cust) setSelectedCustomer(cust);

      setCart(editData.sale_items?.map(item => ({
        ...item,
        product_name: prodData?.find(p => p.product_id === item.product_id)?.product_name || item.product_id,
        tax_amount: (item.total_price * ((item.cgst || 0) + (item.sgst || 0) + (item.igst || 0))) / 100
      })) || []);

      setDiscount(editData.discount || 0);
      setTransport(editData.transport || 0);
      setAdvance(editData.advance_amount || 0);
      setPayStatus(editData.payment_status || 'Pending');
      setPayMethod(editData.payment_method || 'Cash');
      setNotes(editData.notes || '');
      setInvoiceNo(editData.invoice_no || '');
      setSaleDate(editData.sale_date?.split('T')[0] || new Date().toISOString().split('T')[0]);
      setDeliveryDate(editData.delivery_date?.split('T')[0] || '');
      setAddress(editData.customer_address || '');
      setOrderStatus(editData.order_status || 'Delivered');

      const noteText = editData.notes || '';
      if (noteText.includes('[Company: B.N. Sharma Industries]') || noteText.includes('[B.N. Sharma Industries]')) {
        setKachaCompany('B.N. Sharma Industries');
      } else {
        setKachaCompany('Aaditya Industries');
      }
      if (noteText.includes('[Kacha Bill]') || editData.bill_type === 'kacha' || editData.is_kacha) {
        setBillType('kacha');
        setWithoutGst(true);
      }
    }
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return alert('Select a product first.');
    if (qty <= 0) return alert('Quantity must be greater than 0.');

    const baseAmount = qty * price;

    // Tax logic based on product setup
    const cgstRate = selectedProduct.cgst || 0;
    const sgstRate = selectedProduct.sgst || 0;
    const igstRate = selectedProduct.igst || 0;

    const taxAmount = (baseAmount * (cgstRate + sgstRate + igstRate)) / 100;

    // We generate a frontend UUID-like ID for the sale_item_id or just use Date.now() for simplicity
    const item = {
      sale_item_id: `SI${Date.now()}${Math.floor(Math.random() * 100)}`,
      product_id: selectedProduct.product_id,
      product_name: selectedProduct.product_name, // Store for UI only, won't insert to DB if it doesn't exist
      quantity: qty,
      unit_price: price,
      cgst: cgstRate,
      sgst: sgstRate,
      igst: igstRate,
      total_price: baseAmount,
      tax_amount: taxAmount // For UI only
    };

    setCart([...cart, item]);
    setSelectedProduct(null);
    setQty(1);
    setPrice(0);
  };

  const removeFromCart = (index) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.total_price, 0);
  const cgstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_price * (item.cgst || 0) / 100), 0);
  const sgstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_price * (item.sgst || 0) / 100), 0);
  const igstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_price * (item.igst || 0) / 100), 0);
  const taxTotal = cgstTotal + sgstTotal + igstTotal;
  const grandTotal = subtotal + taxTotal - Number(discount) + Number(transport);
  const currentAmountPaid = editData
    ? (Number(editData.amount_paid || 0) + (Number(advance) - Number(editData.advance_amount || 0)))
    : Number(advance);
  const dues = grandTotal - currentAmountPaid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return alert('Please select a customer.');
    if (cart.length === 0) return alert('Cart is empty.');

    setIsSubmitting(true);

    // Generate Sequence ID
    let saleId = '';
    if (editData) {
      saleId = editData.sale_id;
    } else {
      saleId = await generateId('SALE_ID', 'AIND/SALE/');
    }

    const isKachaBill = billType === 'kacha';
    let formattedNotes = notes || '';
    if (isKachaBill) {
      if (!formattedNotes.includes('[Kacha Bill]')) {
        formattedNotes = formattedNotes ? `${formattedNotes} [Kacha Bill]` : '[Kacha Bill]';
      }
      if (kachaCompany === 'B.N. Sharma Industries') {
        if (!formattedNotes.includes('[Company: B.N. Sharma Industries]')) {
          formattedNotes = `${formattedNotes} [Company: B.N. Sharma Industries]`;
        }
      } else {
        formattedNotes = formattedNotes.replace(/\[Company: B\.N\. Sharma Industries\]/g, '').replace(/\[B\.N\. Sharma Industries\]/g, '').trim();
      }
    } else {
      formattedNotes = formattedNotes.replace(/\[Kacha Bill\]/g, '').replace(/\[Company: B\.N\. Sharma Industries\]/g, '').replace(/\[B\.N\. Sharma Industries\]/g, '').trim();
    }

    const saleData = {
      sale_id: saleId,
      invoice_no: invoiceNo || saleId,
      customer_id: isManualCustomer ? null : selectedCustomer.customer_id,
      customer_name: isManualCustomer ? manualName : selectedCustomer.cust_comp_name,
      customer_phone: isManualCustomer ? '' : selectedCustomer.cust_comp_person_no,
      customer_email: isManualCustomer ? '' : selectedCustomer.cust_email,
      customer_gstno: isManualCustomer ? manualGst : (selectedCustomer.cust_gst_no || ''),
      customer_address: address,
      sale_date: saleDate,
      delivery_date: deliveryDate || null,
      total_amount: subtotal,
      discount: Number(discount),
      cgst: isKachaBill ? 0 : cgstTotal,
      sgst: isKachaBill ? 0 : sgstTotal,
      igst: isKachaBill ? 0 : igstTotal,
      transport: Number(transport),
      grand_total: grandTotal,
      advance_amount: Number(advance),
      payment_status: payStatus,
      payment_method: payMethod,
      order_status: orderStatus,
      amount_paid: currentAmountPaid,
      notes: formattedNotes
    };

    try {
      if (editData) {
        const { error: saleError } = await supabase.from('sales').update(saleData).eq('sale_id', editData.sale_id);
        if (saleError) throw saleError;

        // Revert old stock
        for (let oldItem of (editData.sale_items || [])) {
          const { data: stockData } = await supabase.from('stock').select('*').eq('product_id', oldItem.product_id).maybeSingle();
          if (stockData) {
            await supabase.from('stock').update({ quantity: stockData.quantity + oldItem.quantity }).eq('product_id', oldItem.product_id);
          }
        }

        // Delete old items and insert new
        await supabase.from('sale_items').delete().eq('sale_id', editData.sale_id);
      } else {
        const { error: saleError } = await supabase.from('sales').insert([saleData]);
        if (saleError) throw saleError;
      }

      const itemsToInsert = cart.map(item => ({
        sale_item_id: item.sale_item_id,
        sale_id: saleId,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        cgst: withoutGst ? 0 : item.cgst,
        sgst: withoutGst ? 0 : item.sgst,
        igst: withoutGst ? 0 : item.igst,
        total_price: item.total_price
      }));

      const { error: itemsError } = await supabase.from('sale_items').insert(itemsToInsert);
      if (itemsError) throw itemsError;



      // Update customer balance based on dues difference
      const oldDues = editData ? (editData.grand_total - (editData.amount_paid || editData.advance_amount || 0)) : 0;

      if (editData && (editData.customer_id !== selectedCustomer.customer_id && editData.customer_name !== selectedCustomer.cust_comp_name)) {
        // Fetch old customer and revert their dues
        let oldCustomerQuery = supabase.from('customers').select('customer_balance');
        if (editData.customer_id) {
          oldCustomerQuery = oldCustomerQuery.eq('customer_id', editData.customer_id);
        } else {
          oldCustomerQuery = oldCustomerQuery.eq('cust_comp_name', editData.customer_name);
        }
        const { data: oldCustomer } = await oldCustomerQuery.maybeSingle();
        if (oldCustomer) {
          const oldNewBalance = Number(oldCustomer.customer_balance || 0) - oldDues;
          if (editData.customer_id) {
            await supabase.from('customers').update({ customer_balance: oldNewBalance }).eq('customer_id', editData.customer_id);
          } else {
            await supabase.from('customers').update({ customer_balance: oldNewBalance }).eq('cust_comp_name', editData.customer_name);
          }
        }
        // Add new dues completely to the new customer
        const newBalance = Number(selectedCustomer.customer_balance || 0) + dues;
        await supabase.from('customers').update({ customer_balance: newBalance }).eq('customer_id', selectedCustomer.customer_id);
      } else {
        const duesDiff = dues - oldDues;
        if (duesDiff !== 0) {
          const newBalance = Number(selectedCustomer.customer_balance || 0) + duesDiff;
          await supabase.from('customers').update({ customer_balance: newBalance }).eq('customer_id', selectedCustomer.customer_id);
        }
      }

      // Apply new stock (decrease stock for sales)
      for (let item of cart) {
        const { data: stockData } = await supabase.from('stock').select('*').eq('product_id', item.product_id).maybeSingle();
        if (stockData) {
          await supabase.from('stock').update({ quantity: stockData.quantity - item.quantity }).eq('product_id', item.product_id);
        } else {
          const newStockId = await generateId('STOCK_ID', 'AIND/STK/');
          await supabase.from('stock').insert([{ stock_id: newStockId, product_id: item.product_id, quantity: -item.quantity, location: 'Main Warehouse', min_quantity: 0 }]);
        }
      }

      // Log Transaction with reference tracking
      const partyName = isManualCustomer ? manualName : (selectedCustomer?.cust_comp_name || '');
      if (editData) {
        const extraPayment = Number(advance) - Number(editData.advance_amount || 0);
        if (extraPayment > 0) {
          await logTransaction('Income', extraPayment, `Additional Payment - Sale Invoice ${saleId} (${partyName})`, payMethod, saleId, 'sales', saleDate, dues);
        } else if (extraPayment < 0) {
          await logTransaction('Expense', Math.abs(extraPayment), `Refund - Sale Invoice ${saleId} (${partyName})`, payMethod, saleId, 'sales', saleDate, dues);
        }
      } else {
        if (Number(advance) > 0) {
          await logTransaction('Income', Number(advance), `Advance Payment - Sale Invoice ${saleId} (${partyName})`, payMethod, saleId, 'sales', saleDate, dues);
        }
      }

      toast.success(`Sale ${editData ? 'updated' : 'created'} successfully!`);
      onSuccess();
    } catch (error) {
      console.error(error);
      toast.error(`Error ${editData ? 'updating' : 'creating'} sale.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateQuotation = async () => {
    if (!selectedCustomer) return alert("Please select a customer for the quotation.");
    if (cart.length === 0) return alert("Cart is empty.");

    setIsSubmitting(true);
    try {
      const quoteId = await generateId('QUOTE_ID', 'AIND/QT/');
      const isKachaBill = billType === 'kacha';
      let formattedNotes = notes || '';
      if (isKachaBill) {
        if (!formattedNotes.includes('[Kacha Bill]')) {
          formattedNotes = formattedNotes ? `${formattedNotes} [Kacha Bill]` : '[Kacha Bill]';
        }
        if (kachaCompany === 'B.N. Sharma Industries') {
          if (!formattedNotes.includes('[Company: B.N. Sharma Industries]')) {
            formattedNotes = `${formattedNotes} [Company: B.N. Sharma Industries]`;
          }
        }
      }

      const quoteData = {
        sale_id: quoteId,
        invoice_no: invoiceNo || quoteId,
        customer_id: isManualCustomer ? null : selectedCustomer.customer_id,
        customer_name: isManualCustomer ? manualName : selectedCustomer.cust_comp_name,
        customer_phone: isManualCustomer ? '' : (selectedCustomer?.cust_comp_person_no || ''),
        customer_email: isManualCustomer ? '' : (selectedCustomer?.cust_email || ''),
        customer_gstno: isManualCustomer ? manualGst : (selectedCustomer?.cust_gst_no || ''),
        customer_address: address,
        sale_date: saleDate,
        delivery_date: deliveryDate || null,
        total_amount: subtotal,
        discount: Number(discount || 0),
        cgst: (isKachaBill || withoutGst) ? 0 : cgstTotal,
        sgst: (isKachaBill || withoutGst) ? 0 : sgstTotal,
        igst: (isKachaBill || withoutGst) ? 0 : igstTotal,
        transport: Number(transport || 0),
        grand_total: grandTotal,
        advance_amount: Number(advance || 0),
        payment_status: 'Pending',
        payment_method: payMethod,
        order_status: 'Quotation',
        amount_paid: 0,
        notes: formattedNotes
      };

      const { error: saleError } = await supabase.from('sales').insert([quoteData]);
      if (saleError) throw saleError;

      const itemsToInsert = cart.map(item => ({
        sale_item_id: item.sale_item_id,
        sale_id: quoteId,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        cgst: (isKachaBill || withoutGst) ? 0 : item.cgst,
        sgst: (isKachaBill || withoutGst) ? 0 : item.sgst,
        igst: (isKachaBill || withoutGst) ? 0 : item.igst,
        total_price: item.total_price
      }));

      const { error: itemsError } = await supabase.from('sale_items').insert(itemsToInsert);
      if (itemsError) throw itemsError;

      const pdfData = {
        ...quoteData,
        id: quoteId,
        tax_total: (isKachaBill || withoutGst) ? 0 : taxTotal,
        withoutGst: withoutGst,
        company_name: isKachaBill ? kachaCompany : 'Aaditya Industries'
      };

      await generateIndividualInvoicePDF('sale', pdfData, cart, true, [], isKachaBill);
      toast.success("Quotation saved & PDF generated!");
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("Quotation error:", err);
      toast.error("Failed to save quotation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = { width: '100%', padding: '0.75rem', border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '1rem', outline: 'none', transition: 'border-color 0.2s' };
  const labelStyle = { display: 'block', marginBottom: '0.35rem', fontWeight: '600', fontSize: '0.85rem', color: '#334155' };

  return (
    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' }}>
      {/* Header Bar with Back Button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {onBack && (
            <button
              onClick={onBack}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#f1f5f9', border: 'none', cursor: 'pointer', color: '#334155' }}
              title="Back"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#0f172a' }}>
              {editData ? `Edit Sale Invoice (${editData.sale_id})` : 'Create New Sale Invoice'}
            </h2>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              {editData ? 'Update order items, payment status & billing' : 'Generate tax invoice / cash memo for customer order'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            backgroundColor: billType === 'pakka' ? '#f0f9ff' : '#fffbeb',
            color: billType === 'pakka' ? '#0284c7' : '#b45309',
            border: `1px solid ${billType === 'pakka' ? '#bae6fd' : '#fde68a'}`
          }}>
            {billType === 'pakka' ? '🧾 Pakka GST Bill' : '📝 Kacha Bill'}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* LEFT COLUMN: Customer & Order Details */}
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            1. Customer Details
          </h3>
          
          <label style={labelStyle}>Select Customer *</label>
          <select
            style={inputStyle}
            onChange={(e) => {
              if (e.target.value === 'MANUAL') {
                setIsManualCustomer(true);
                setSelectedCustomer({ customer_id: 'MANUAL', cust_comp_name: 'Manual' });
                setAddress('');
              } else {
                setIsManualCustomer(false);
                const cust = customers.find(c => c.customer_id === e.target.value);
                setSelectedCustomer(cust);
                if (cust) setAddress(cust.cust_address || '');
              }
            }}
            value={selectedCustomer?.customer_id || ''}
            disabled={!!editData}
          >
            <option value="" disabled>Select a customer...</option>
            <option value="MANUAL">-- Manual / Walk-in Customer --</option>
            {customers.map(c => (
              <option key={c.customer_id} value={c.customer_id}>{c.cust_comp_name} ({c.cust_comp_person_no || 'No Phone'})</option>
            ))}
          </select>

          {isManualCustomer && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div>
                <label style={labelStyle}>Customer Name *</label>
                <input type="text" style={{ ...inputStyle, marginBottom: 0 }} value={manualName} onChange={e => setManualName(e.target.value)} placeholder="e.g. John Doe" required />
              </div>
              <div>
                <label style={labelStyle}>GST No (Optional)</label>
                <input type="text" style={{ ...inputStyle, marginBottom: 0 }} value={manualGst} onChange={e => setManualGst(e.target.value)} placeholder="27AAAAA0000A1Z5" />
              </div>
            </div>
          )}

          {selectedCustomer && !isManualCustomer && (
            <div style={{ padding: '0.85rem 1rem', backgroundColor: '#f0f9ff', borderRadius: '10px', border: '1px solid #bae6fd', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 'bold', color: '#0369a1', fontSize: '0.95rem' }}>{selectedCustomer.cust_comp_name}</div>
                <div style={{ fontSize: '0.8rem', color: '#0284c7' }}>📞 {selectedCustomer.cust_comp_person_no || 'No Phone'}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Account Dues</span>
                <div style={{ fontWeight: 'bold', color: Number(selectedCustomer.customer_balance || 0) > 0 ? '#ef4444' : '#10b981', fontSize: '0.95rem' }}>
                  ₹{Number(selectedCustomer.customer_balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          )}

          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem', marginTop: '1.5rem' }}>
            2. Billing & Delivery Options
          </h3>

          {/* Bill Type Selector */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={labelStyle}>Bill Type</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => {
                  setBillType('pakka');
                  setWithoutGst(false);
                }}
                style={{
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: billType === 'pakka' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  backgroundColor: billType === 'pakka' ? '#f0f9ff' : 'white',
                  color: billType === 'pakka' ? '#0369a1' : '#475569',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ fontSize: '0.9rem' }}>🧾 Pakka GST Bill</div>
                <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: '#64748b' }}>Tax Invoice with GST breakdown</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBillType('kacha');
                  setWithoutGst(true);
                }}
                style={{
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: billType === 'kacha' ? '2px solid #d97706' : '1px solid #cbd5e1',
                  backgroundColor: billType === 'kacha' ? '#fffbeb' : 'white',
                  color: billType === 'kacha' ? '#b45309' : '#475569',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ fontSize: '0.9rem' }}>📝 Kacha Bill (Estimate)</div>
                <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: '#64748b' }}>Cash memo without tax line items</div>
              </button>
            </div>

            {billType === 'kacha' && (
              <div style={{
                marginTop: '0.75rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#fffbeb',
                borderRadius: '10px',
                border: '1px solid #fde68a'
              }}>
                <label style={{ ...labelStyle, color: '#b45309', marginBottom: '0.35rem' }}>
                  🏢 Kacha Bill Company Name
                </label>
                <select
                  style={{
                    ...inputStyle,
                    marginBottom: '0.5rem',
                    backgroundColor: 'white',
                    borderColor: '#fcd34d',
                    fontWeight: '600',
                    color: '#78350f'
                  }}
                  value={kachaCompany}
                  onChange={(e) => setKachaCompany(e.target.value)}
                >
                  <option value="Aaditya Industries">Aaditya Industries</option>
                  <option value="B.N. Sharma Industries">B.N. Sharma Industries</option>
                </select>
                <div style={{ fontSize: '0.8rem', color: '#92400e', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>📍 Address:</span>
                  <span style={{ fontWeight: 'bold' }}>
                    {kachaCompany === 'B.N. Sharma Industries' 
                      ? 'Pirmohani, Rajendra Path, Patna - 800003' 
                      : 'Devi Sthan, Lohanipur-3, Patna, Bihar - 800003'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>Invoice No (Optional)</label>
              <input type="text" style={inputStyle} value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} placeholder="Auto-generated..." />
            </div>
            <div>
              <label style={labelStyle}>Order Status</label>
              <select style={inputStyle} value={orderStatus} onChange={e => setOrderStatus(e.target.value)}>
                <option>Pending</option>
                <option>Processing</option>
                <option>Shipped</option>
                <option>Delivered</option>
                <option>Cancelled</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Sale Date</label>
              <input type="date" style={inputStyle} value={saleDate} onChange={e => setSaleDate(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Delivery Date</label>
              <input type="date" style={inputStyle} value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Address / Site Location</label>
              <input type="text" style={{ ...inputStyle, marginBottom: 0 }} value={address} onChange={e => setAddress(e.target.value)} placeholder="Shipping address or site location..." />
            </div>
          </div>
          <div style={{ marginBottom: '1rem', marginTop: '1rem' }}>
            <label style={labelStyle}>Notes / Special Instructions</label>
            <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: '70px', marginBottom: 0 }} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Foam seat density 32, delivery via tempo..."></textarea>
          </div>

          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem', marginTop: '1.5rem' }}>
            3. Add Item to Sale
          </h3>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '2 1 180px' }}>
              <label style={labelStyle}>Select Product</label>
              <select
                style={inputStyle}
                value={selectedProduct?.product_id || ''}
                onChange={(e) => {
                  const p = products.find(prod => prod.product_id === e.target.value);
                  setSelectedProduct(p);
                  setPrice(p?.selling_rate || 0);
                }}
              >
                <option value="" disabled>Choose item...</option>
                {products.map(p => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_name} (₹{p.selling_rate || 0})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ flex: '1 1 80px' }}>
              <label style={labelStyle}>Qty</label>
              <input type="number" style={inputStyle} value={qty} onChange={(e) => setQty(Number(e.target.value))} min="1" />
            </div>
            <div style={{ flex: '1 1 100px' }}>
              <label style={labelStyle}>Price (₹)</label>
              <input type="number" style={inputStyle} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
          </div>
          <button 
            type="button"
            onClick={handleAddToCart} 
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem', boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)' }}
          >
            <Plus size={16} /> Add Product to Bill
          </button>
        </div>

        {/* RIGHT COLUMN: Cart & Financial Summary */}
        <div style={{ backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            4. Cart & Order Breakdown
          </h3>

          <div style={{ minHeight: '160px', flex: 1, marginBottom: '1rem', overflowX: 'auto' }}>
            {cart.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8', border: '2px dashed #cbd5e1', borderRadius: '8px' }}>
                🛒 Cart is empty. Add products from the left side.
              </div>
            ) : (
              <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #cbd5e1', textAlign: 'left', color: '#475569' }}>
                    <th style={{ paddingBottom: '0.5rem' }}>Item</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'center' }}>Qty</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'right' }}>Rate</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'right' }}>Total</th>
                    <th style={{ paddingBottom: '0.5rem' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '0.65rem 0', fontWeight: '600', color: '#0f172a' }}>{item.product_name}</td>
                      <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                      <td style={{ textAlign: 'right' }}>₹{item.unit_price}</td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#0f172a' }}>₹{item.total_price.toFixed(2)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button onClick={() => removeFromCart(i)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="Remove item">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Financial Breakdown */}
          <div style={{ borderTop: '2px solid #cbd5e1', paddingTop: '1rem' }}>
            <div style={{ backgroundColor: 'white', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', color: '#64748b', fontSize: '0.875rem' }}>
                <span>Subtotal</span>
                <span style={{ fontWeight: '600', color: '#0f172a' }}>₹{subtotal.toFixed(2)}</span>
              </div>

              {!withoutGst && taxTotal > 0 && (
                <>
                  {cgstTotal > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem', color: '#64748b', fontSize: '0.8rem' }}>
                      <span>+ CGST</span>
                      <span>₹{cgstTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {sgstTotal > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem', color: '#64748b', fontSize: '0.8rem' }}>
                      <span>+ SGST</span>
                      <span>₹{sgstTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {igstTotal > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem', color: '#64748b', fontSize: '0.8rem' }}>
                      <span>+ IGST</span>
                      <span>₹{igstTotal.toFixed(2)}</span>
                    </div>
                  )}
                </>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'bold' }}>- Discount (₹)</label>
                  <input type="number" style={{ ...inputStyle, padding: '0.4rem', marginBottom: 0, backgroundColor: '#f8fafc' }} value={discount} onChange={e => setDiscount(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'bold' }}>+ Freight/Transport (₹)</label>
                  <input type="number" style={{ ...inputStyle, padding: '0.4rem', marginBottom: 0, backgroundColor: '#f8fafc' }} value={transport} onChange={e => setTransport(e.target.value)} />
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #cbd5e1', marginTop: '0.75rem', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a' }}>Grand Total</span>
                <span style={{ fontSize: '1.35rem', fontWeight: '900', color: 'var(--primary)' }}>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', backgroundColor: '#f1f5f9', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
              <input type="checkbox" id="noGstSale" checked={withoutGst} onChange={(e) => setWithoutGst(e.target.checked)} style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer' }} />
              <label htmlFor="noGstSale" style={{ cursor: 'pointer', fontWeight: '600', color: '#334155', fontSize: '0.85rem' }}>
                Apply 0% Tax (Without GST)
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#475569' }}>Advance Received (₹)</label>
                <input type="number" style={{ ...inputStyle, padding: '0.5rem', marginBottom: 0 }} value={advance} onChange={e => setAdvance(e.target.value)} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#ef4444' }}>Balance Due (₹)</label>
                <div style={{ padding: '0.5rem', fontWeight: 'bold', color: dues > 0 ? '#ef4444' : '#10b981', fontSize: '1.1rem' }}>
                  ₹{dues.toFixed(2)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Payment Status</label>
                <select style={{ ...inputStyle, padding: '0.5rem', marginBottom: 0 }} value={payStatus} onChange={e => setPayStatus(e.target.value)}>
                  <option>Pending</option>
                  <option>Paid</option>
                  <option>Partial</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Payment Method</label>
                <select style={{ ...inputStyle, padding: '0.5rem', marginBottom: 0 }} value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                  <option>Cash</option>
                  <option>UPI</option>
                  <option>Card</option>
                  <option>Bank Transfer</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button 
                type="button"
                onClick={handleSubmit} 
                disabled={isSubmitting} 
                style={{ flex: 2, padding: '0.85rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: isSubmitting ? 'not-allowed' : 'pointer', fontSize: '1rem', boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)' }}
              >
                {isSubmitting ? 'Saving...' : (editData ? 'Update Invoice & Save' : 'Generate Bill & Save')}
              </button>
              {!editData && (
                <button 
                  type="button"
                  onClick={handleGenerateQuotation} 
                  style={{ flex: 1, padding: '0.85rem', background: 'white', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                  Quotation PDF
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSaleForm;
