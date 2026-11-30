import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { Trash2, Plus, ArrowLeft } from 'lucide-react';
import { logTransaction } from '../../utils/transactionLogger';
import { generateId } from '../../utils/sequenceManager';
import toast from 'react-hot-toast';

const CreatePurchaseForm = ({ onBack, onSuccess, editData }) => {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [withoutGst, setWithoutGst] = useState(false);

  // Selection States
  const [selectedSupplier, setSelectedSupplier] = useState(null);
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
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [address, setAddress] = useState('');
  const [orderStatus, setOrderStatus] = useState('Received');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: suppData } = await supabase.from('suppliers').select('*');
    setSuppliers(suppData || []);

    const { data: prodData } = await supabase.from('products').select('*');
    setProducts(prodData || []);

    if (editData) {
      const supp = suppData?.find(s => s.supplier_id === editData.supplier_id);
      if (supp) setSelectedSupplier(supp);

      setCart(editData.purchase_items?.map(item => ({
        ...item,
        product_name: prodData?.find(p => p.product_id === item.product_id)?.product_name || item.product_id,
        tax_amount: (item.total_cost * ((item.cgst || 0) + (item.sgst || 0) + (item.igst || 0))) / 100
      })) || []);

      setDiscount(editData.discount || 0);
      setTransport(editData.transport || 0);
      setAdvance(editData.advance_amount || 0);
      setPayStatus(editData.payment_status || 'Pending');
      setPayMethod(editData.payment_method || 'Cash');
      setNotes(editData.notes || '');
      setPurchaseDate(editData.purchase_date?.split('T')[0] || new Date().toISOString().split('T')[0]);
      setDeliveryDate(editData.delivery_date?.split('T')[0] || '');
      setAddress(editData.supplier_address || '');
      setOrderStatus(editData.order_status || 'Received');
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

    const item = {
      purchase_item_id: `PI${Date.now()}${Math.floor(Math.random() * 100)}`,
      product_id: selectedProduct.product_id,
      product_name: selectedProduct.product_name,
      quantity: qty,
      unit_cost: price,
      cgst: cgstRate,
      sgst: sgstRate,
      igst: igstRate,
      total_cost: baseAmount,
      tax_amount: taxAmount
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
  const subtotal = cart.reduce((sum, item) => sum + item.total_cost, 0);
  const cgstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_cost * (item.cgst || 0) / 100), 0);
  const sgstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_cost * (item.sgst || 0) / 100), 0);
  const igstTotal = withoutGst ? 0 : cart.reduce((sum, item) => sum + (item.total_cost * (item.igst || 0) / 100), 0);
  const taxTotal = cgstTotal + sgstTotal + igstTotal;
  const grandTotal = subtotal + taxTotal - Number(discount) + Number(transport);
  const currentAmountPaid = editData 
    ? (Number(editData.amount_paid || 0) + (Number(advance) - Number(editData.advance_amount || 0)))
    : Number(advance);
  const dues = grandTotal - currentAmountPaid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSupplier) return alert('Please select a supplier.');
    if (cart.length === 0) return alert('Cart is empty.');

    setIsSubmitting(true);

    let purchaseId = '';
    if (editData) {
      purchaseId = editData.purchase_id;
    } else {
      purchaseId = await generateId('PURCHASE_ID', 'AIND/PUR/');
    }

    const purchaseData = {
      purchase_id: purchaseId,
      supplier_id: selectedSupplier.supplier_id,
      purchase_date: purchaseDate,
      delivery_date: deliveryDate || null,
      total_amount: subtotal,
      discount: Number(discount),
      cgst: cgstTotal,
      sgst: sgstTotal,
      igst: igstTotal,
      tax: taxTotal,
      transport: Number(transport),
      grand_total: grandTotal,
      advance_amount: Number(advance),
      payment_status: payStatus,
      payment_method: payMethod,
      order_status: orderStatus,
      amount_paid: currentAmountPaid,
      notes
    };

    try {
      if (editData) {
        const { error: purError } = await supabase.from('purchases').update(purchaseData).eq('purchase_id', editData.purchase_id);
        if (purError) throw purError;

        // Revert old stock
        for (let oldItem of (editData.purchase_items || [])) {
          const { data: stockData } = await supabase.from('stock').select('*').eq('product_id', oldItem.product_id).maybeSingle();
          if (stockData) {
            await supabase.from('stock').update({ quantity: stockData.quantity - oldItem.quantity }).eq('product_id', oldItem.product_id);
          }
        }

        await supabase.from('purchase_items').delete().eq('purchase_id', editData.purchase_id);
      } else {
        const { error: purError } = await supabase.from('purchases').insert([purchaseData]);
        if (purError) throw purError;
      }

      const itemsData = cart.map(item => ({
        purchase_item_id: item.purchase_item_id,
        purchase_id: purchaseId,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_cost: item.unit_cost,
        cgst: withoutGst ? 0 : item.cgst,
        sgst: withoutGst ? 0 : item.sgst,
        igst: withoutGst ? 0 : item.igst,
        total_cost: item.total_cost
      }));

      const { error: itemsError } = await supabase.from('purchase_items').insert(itemsData);
      if (itemsError) throw itemsError;



      // Update supplier balance
      const oldDues = editData ? (editData.grand_total - (editData.amount_paid || editData.advance_amount || 0)) : 0;
      
      if (editData && editData.supplier_id !== selectedSupplier.supplier_id) {
        // Fetch old supplier and revert their dues
        const { data: oldSupplier } = await supabase.from('suppliers').select('supplier_balance').eq('supplier_id', editData.supplier_id).maybeSingle();
        if (oldSupplier) {
          const oldNewBalance = Number(oldSupplier.supplier_balance || 0) - oldDues;
          await supabase.from('suppliers').update({ supplier_balance: oldNewBalance }).eq('supplier_id', editData.supplier_id);
        }
        // Add new dues completely to the new supplier
        const newBalance = Number(selectedSupplier.supplier_balance || 0) + dues;
        await supabase.from('suppliers').update({ supplier_balance: newBalance }).eq('supplier_id', selectedSupplier.supplier_id);
      } else {
        const duesDiff = dues - oldDues;
        if (duesDiff !== 0) {
          const newBalance = Number(selectedSupplier.supplier_balance || 0) + duesDiff;
          await supabase.from('suppliers').update({ supplier_balance: newBalance }).eq('supplier_id', selectedSupplier.supplier_id);
        }
      }

      // Apply new stock
      for (let item of cart) {
        const { data: stockData } = await supabase.from('stock').select('*').eq('product_id', item.product_id).maybeSingle();
        if (stockData) {
          await supabase.from('stock').update({ quantity: stockData.quantity + item.quantity }).eq('product_id', item.product_id);
        } else {
          const newStockId = await generateId('STOCK_ID', 'AIND/STK/');
          await supabase.from('stock').insert([{ stock_id: newStockId, product_id: item.product_id, quantity: item.quantity, location: 'Main Warehouse', min_quantity: 0 }]);
        }
      }

      // Log Transaction with reference linking
      const partyName = selectedSupplier?.supp_comp_name || '';
      if (editData) {
        const extraPayment = Number(advance) - Number(editData.advance_amount || 0);
        if (extraPayment > 0) {
          await logTransaction('Expense', extraPayment, `Additional Payment - Purchase Order ${purchaseId} (${partyName})`, payMethod, purchaseId, 'purchases', purchaseDate, dues);
        } else if (extraPayment < 0) {
          await logTransaction('Income', Math.abs(extraPayment), `Refund - Purchase Order ${purchaseId} (${partyName})`, payMethod, purchaseId, 'purchases', purchaseDate, dues);
        }
      } else {
        if (Number(advance) > 0) {
          await logTransaction('Expense', Number(advance), `Advance Payment - Purchase Order ${purchaseId} (${partyName})`, payMethod, purchaseId, 'purchases', purchaseDate, dues);
        }
      }

      toast.success(`Purchase Order ${editData ? 'updated' : 'created'} successfully!`);
      onSuccess();
    } catch (error) {
      console.error(error);
      toast.error(`Error ${editData ? 'updating' : 'creating'} purchase order.`);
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
              {editData ? `Edit Purchase Order (${editData.purchase_id})` : 'Create New Purchase Order'}
            </h2>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              {editData ? 'Update raw material / stock inward entry' : 'Record purchase order from supplier & update warehouse stock'}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* LEFT COLUMN: Form */}
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            1. Supplier / Vendor Details
          </h3>
          <label style={labelStyle}>Select Supplier *</label>
          <select
            style={inputStyle}
            onChange={(e) => {
              const supp = suppliers.find(s => s.supplier_id === e.target.value);
              setSelectedSupplier(supp);
              if (supp) setAddress(supp.supp_address || '');
            }}
            value={selectedSupplier?.supplier_id || ''}
            disabled={!!editData}
          >
            <option value="" disabled>Select a supplier...</option>
            {suppliers.map(s => (
              <option key={s.supplier_id} value={s.supplier_id}>
                {s.supp_comp_name} ({s.supp_comp_no || 'No Phone'})
              </option>
            ))}
          </select>

          {selectedSupplier && (
            <div style={{ padding: '0.85rem 1rem', backgroundColor: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 'bold', color: '#166534', fontSize: '0.95rem' }}>{selectedSupplier.supp_comp_name}</div>
                <div style={{ fontSize: '0.8rem', color: '#15803d' }}>📞 {selectedSupplier.supp_comp_no || 'No Phone'}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Payable Dues</span>
                <div style={{ fontWeight: 'bold', color: Number(selectedSupplier.supplier_balance || 0) > 0 ? '#ef4444' : '#10b981', fontSize: '0.95rem' }}>
                  ₹{Number(selectedSupplier.supplier_balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          )}

          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem', marginTop: '1.5rem' }}>
            2. Order & Delivery Details
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>Order Status</label>
              <select style={inputStyle} value={orderStatus} onChange={e => setOrderStatus(e.target.value)}>
                <option>Pending</option>
                <option>Ordered</option>
                <option>Shipped</option>
                <option>Received</option>
                <option>Cancelled</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Purchase Date</label>
              <input type="date" style={inputStyle} value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Expected Delivery</label>
              <input type="date" style={inputStyle} value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Warehouse / Delivery Address</label>
              <input type="text" style={{ ...inputStyle, marginBottom: 0 }} value={address} onChange={e => setAddress(e.target.value)} placeholder="Main Warehouse, Factory Gate 1..." />
            </div>
          </div>
          <div style={{ marginBottom: '1rem', marginTop: '1rem' }}>
            <label style={labelStyle}>Notes / Remarks</label>
            <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: '70px', marginBottom: 0 }} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Raw material batch #104, quality checked..."></textarea>
          </div>

          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem', marginTop: '1.5rem' }}>
            3. Add Item to Purchase Order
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
                  setPrice(p?.purchase_rate || 0);
                }}
              >
                <option value="" disabled>Choose item...</option>
                {products.map(p => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_name} (Cost: ₹{p.purchase_rate || 0})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ flex: '1 1 80px' }}>
              <label style={labelStyle}>Qty</label>
              <input type="number" style={inputStyle} value={qty} onChange={(e) => setQty(Number(e.target.value))} min="1" />
            </div>
            <div style={{ flex: '1 1 100px' }}>
              <label style={labelStyle}>Unit Cost (₹)</label>
              <input type="number" style={inputStyle} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
          </div>
          <button 
            type="button"
            onClick={handleAddToCart} 
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem', boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)' }}
          >
            <Plus size={16} /> Add Item to PO
          </button>
        </div>

        {/* RIGHT COLUMN: Cart & Financial Summary */}
        <div style={{ backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            4. PO Cart & Financial Summary
          </h3>

          <div style={{ minHeight: '160px', flex: 1, marginBottom: '1rem', overflowX: 'auto' }}>
            {cart.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8', border: '2px dashed #cbd5e1', borderRadius: '8px' }}>
                📦 Cart is empty. Add items from the left side.
              </div>
            ) : (
              <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #cbd5e1', textAlign: 'left', color: '#475569' }}>
                    <th style={{ paddingBottom: '0.5rem' }}>Item</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'center' }}>Qty</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'right' }}>Cost</th>
                    <th style={{ paddingBottom: '0.5rem', textAlign: 'right' }}>Total</th>
                    <th style={{ paddingBottom: '0.5rem' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '0.65rem 0', fontWeight: '600', color: '#0f172a' }}>{item.product_name}</td>
                      <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                      <td style={{ textAlign: 'right' }}>₹{item.unit_cost}</td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#0f172a' }}>₹{item.total_cost.toFixed(2)}</td>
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
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'bold' }}>+ Freight (₹)</label>
                  <input type="number" style={{ ...inputStyle, padding: '0.4rem', marginBottom: 0, backgroundColor: '#f8fafc' }} value={transport} onChange={e => setTransport(e.target.value)} />
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #cbd5e1', marginTop: '0.75rem', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0f172a' }}>Grand Total</span>
                <span style={{ fontSize: '1.35rem', fontWeight: '900', color: 'var(--primary)' }}>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', backgroundColor: '#f1f5f9', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
              <input type="checkbox" id="noGstPur" checked={withoutGst} onChange={(e) => setWithoutGst(e.target.checked)} style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer' }} />
              <label htmlFor="noGstPur" style={{ cursor: 'pointer', fontWeight: '600', color: '#334155', fontSize: '0.85rem' }}>
                Apply 0% Tax (Without GST)
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#475569' }}>Advance Paid (₹)</label>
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

            <button 
              type="button"
              onClick={handleSubmit} 
              disabled={isSubmitting} 
              style={{ width: '100%', padding: '0.85rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: isSubmitting ? 'not-allowed' : 'pointer', fontSize: '1rem', boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)' }}
            >
              {isSubmitting ? 'Saving...' : (editData ? 'Update PO & Save' : 'Generate PO & Save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePurchaseForm;
