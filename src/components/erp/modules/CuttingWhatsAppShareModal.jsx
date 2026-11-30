import React, { useState, useEffect, useMemo } from 'react';
import ModalWrapper from '../../ModalWrapper';
import { inputStyle, labelStyle } from '../../../styles/formStyles';
import { Send, Copy, BookmarkPlus, Check, DollarSign, Layers, CheckCircle2, MapPin, Navigation, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../../supabase';

const getGoogleMapsUrl = (locStr) => {
  if (!locStr || typeof locStr !== 'string') return '#';
  const trimmed = locStr.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
};

export default function CuttingWhatsAppShareModal({ calcResults, boardType, onClose }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerLocation, setCustomerLocation] = useState('');
  const [customersList, setCustomersList] = useState([]);
  
  // Pricing & Discount State
  const initialRatePerSeat = Math.round(calcResults.totalSellingPrice / Math.max(1, calcResults.seatsAll));
  const [ratePerSeat, setRatePerSeat] = useState(initialRatePerSeat);
  const [discountType, setDiscountType] = useState('flat'); // 'flat' | 'perc'
  const [discountVal, setDiscountVal] = useState(0);
  const [advancePerc, setAdvancePerc] = useState(calcResults.advPerc || 50);
  const [customNotes, setCustomNotes] = useState('');
  const [savingFollowup, setSavingFollowup] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch customer list from Supabase for quick autocomplete
  useEffect(() => {
    supabase.from('customers').select('cust_comp_name, contact_number, cust_address').limit(50).then(({ data }) => {
      if (data) setCustomersList(data);
    });
  }, []);

  const handleCustomerSelect = (name) => {
    setCustomerName(name);
    const found = customersList.find(c => c.cust_comp_name === name);
    if (found) {
      if (found.contact_number) setCustomerPhone(found.contact_number);
      if (found.cust_address && !customerLocation) setCustomerLocation(found.cust_address);
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation aapke device/browser mein supported nahi hai');
      return;
    }
    toast.loading('Current GPS location fetch ho rahi hai...', { id: 'gps-fetch' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const gmapUrl = `https://maps.google.com/?q=${lat},${lng}`;
        setCustomerLocation(gmapUrl);
        toast.success('Live Google Maps GPS location set ho gayi!', { id: 'gps-fetch' });
      },
      (err) => {
        console.warn('GPS error:', err);
        toast.error('Location permission allow karein ya Google Maps link paste karein', { id: 'gps-fetch' });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Calculations
  const seatsAll = Math.max(1, calcResults.seatsAll || 1);
  const seatSubtotal = Number(ratePerSeat || 0) * seatsAll;

  // Calculate discount
  const discountAmount = useMemo(() => {
    const val = Number(discountVal) || 0;
    if (val <= 0) return 0;
    if (discountType === 'perc') {
      return Math.round((seatSubtotal * val) / 100);
    }
    return Math.min(seatSubtotal, val);
  }, [seatSubtotal, discountVal, discountType]);

  const finalPayable = Math.max(0, seatSubtotal - discountAmount);
  const finalPricePerSeat = Math.round(finalPayable / seatsAll);

  // Profit Margin Check for Owner
  const baseCost = calcResults.baseTotalCost || 0;
  const ownerProfit = finalPayable - baseCost;
  const ownerProfitPerSeat = Math.round(ownerProfit / seatsAll);
  const isLoss = ownerProfit < 0;

  const advanceAmount = Math.round((finalPayable * Number(advancePerc)) / 100);
  const balanceDue = finalPayable - advanceAmount;

  // Board label description
  const boardLabel = boardType === 'baggas' ? '🪵 Baggas Board' : boardType === 'mdf' ? '📐 MDF Board' : 'Custom Board';

  // Round Figure Handlers
  const applyRounding = (roundUnit) => {
    const current = finalPayable;
    const rounded = Math.floor(current / roundUnit) * roundUnit;
    const extraDisc = current - rounded;
    if (extraDisc > 0) {
      setDiscountType('flat');
      setDiscountVal(prev => (Number(prev) || 0) + extraDisc);
      toast.success(`Rounded to ₹${rounded.toLocaleString('en-IN')} (-₹${extraDisc} discount)`);
    }
  };

  // Build WhatsApp Message String (without revealing raw sheets/material count)
  const whatsappMessage = useMemo(() => {
    let orderSpecs = '';
    if (calcResults.batchSeaters && calcResults.batchSeaters.length > 0) {
      orderSpecs = calcResults.batchSeaters.map(b => {
        const typeStr = b.deskType === 'double' ? `Both-Side (${b.seater}+${b.seater} = ${b.seater * 2} Seats/set, Shared Back)` : 'Single-Side';
        return `• *${b.sets} Sets × ${b.seater}-Seater ${typeStr} Desk Bench* (*${b.seats} Total Seats*)${b.lockersPerSet > 0 ? ` + ${b.lockersPerSet * b.sets} Lockers` : ''}`;
      }).join('\n');
    } else {
      const typeStr = calcResults.deskType === 'double'
        ? `Both-Side (${calcResults.seatsPerSide}+${calcResults.seatsPerSide} = ${calcResults.seatsPerSide * 2} Seats/set, Shared Central Back Support)`
        : 'Single-Side';
      const seaterTitle = calcResults.deskType === 'double'
        ? `${calcResults.seatsPerSide}-Seater Both-Side`
        : `${calcResults.S}-Seater`;
      orderSpecs = `• *${calcResults.N} Sets × ${seaterTitle} Desk Bench* (${typeStr} → *${calcResults.seatsAll} Total Seats*)${calcResults.L > 0 ? ` + ${calcResults.lockersAll} Lockers` : ''}`;
    }

    let msg = `Namaste ${customerName ? customerName.trim() : 'Customer'} ji 🙏\n`;
    msg += `Aaditya Industries ki taraf se aapka Desk Set Quotation:\n\n`;
    msg += `📋 *Selected Desk Configuration:*\n`;
    msg += `${orderSpecs}\n`;
    if (calcResults.deskType === 'double') {
      msg += `• Layout Style: *Both-Sided Back-to-Back Library Desk (Shared Single Back Support)*\n`;
    }
    msg += `• Total Seating Capacity: *${seatsAll} Seats*\n`;
    msg += `• Board Type: *${boardLabel} (CNC Precision Cut & Edge Finished)*\n\n`;

    msg += `💰 *Commercial Offer:*\n`;
    msg += `• Rate per Seat: *₹${Number(ratePerSeat).toLocaleString('en-IN')} / seat*\n`;
    msg += `• Total Amount (${seatsAll} seats): ₹${seatSubtotal.toLocaleString('en-IN')}\n`;
    if (discountAmount > 0) {
      msg += `• Special Discount: *-₹${discountAmount.toLocaleString('en-IN')}*\n`;
    }
    msg += `• *Final Payable Amount: ₹${finalPayable.toLocaleString('en-IN')}* (Net ₹${finalPricePerSeat} / seat)\n\n`;

    msg += `💳 *Payment Terms:*\n`;
    msg += `• Token Advance (${advancePerc}%): *₹${advanceAmount.toLocaleString('en-IN')}*\n`;
    msg += `• Balance upon Delivery: *₹${balanceDue.toLocaleString('en-IN')}*\n`;

    if (customerLocation.trim()) {
      msg += `📍 Delivery Location: *${customerLocation.trim()}*\n`;
    }

    if (customNotes.trim()) {
      msg += `\n📝 Note: ${customNotes.trim()}\n`;
    }

    msg += `\nFabrication timeline: Advance confirm hone ke 3-5 days mein ready ho jayega.\n`;
    msg += `Kripya reply karke order confirm karein. Dhanyawad! 😊\n\n`;
    msg += `*Aaditya Industries*`;

    return msg;
  }, [customerName, boardLabel, calcResults, seatsAll, ratePerSeat, seatSubtotal, discountAmount, finalPayable, finalPricePerSeat, advancePerc, advanceAmount, balanceDue, customNotes]);

  // Send WhatsApp Action
  const handleSendWhatsApp = () => {
    if (!customerPhone.trim()) {
      toast.error('Kripya Customer Phone / WhatsApp Number daalein');
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(url, '_blank');
  };

  // Copy to Clipboard
  const handleCopyText = () => {
    navigator.clipboard.writeText(whatsappMessage);
    setCopied(true);
    toast.success('WhatsApp message copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  // Auto-Save in Follow-Up CRM
  const handleSaveToFollowUps = async () => {
    if (!customerName.trim()) {
      toast.error('Kripya customer ka naam daalein');
      return;
    }
    setSavingFollowup(true);

    const d = new Date();
    d.setDate(d.getDate() + 2); // default follow up in 2 days
    const nextDate = d.toISOString().split('T')[0];

    const locVal = customerLocation.trim();
    const followUpData = {
      customer_name: customerName.trim(),
      contact_number: customerPhone.trim(),
      location: locVal || null,
      status: 'quote_sent',
      next_followup_date: nextDate,
      notes: `Sent Cutting Quote: ${seatsAll} Seats @ ₹${finalPricePerSeat}/seat = ₹${finalPayable}. Adv: ₹${advanceAmount}. ${customNotes}`.trim(),
      items: [
        {
          product_name: `Desk Set (${boardType.toUpperCase()} - ${calcResults.deskType === 'double' ? 'Both-Side Shared Back' : 'Single-Side'}) - ${seatsAll} Seats`,
          quantity: seatsAll,
          unit_price: finalPricePerSeat
        }
      ]
    };

    let { error } = await supabase.from('customer_followups').insert([followUpData]);
    if (error && (error.code === '42703' || error.code === 'PGRST204' || error.message?.includes('location'))) {
      const fallbackNotes = locVal 
        ? `${followUpData.notes}\n[📍 Location: ${locVal}]` 
        : followUpData.notes;
      const { location, ...rest } = followUpData;
      const res = await supabase.from('customer_followups').insert([{ ...rest, notes: fallbackNotes }]);
      error = res.error;
    }

    setSavingFollowup(false);

    if (error) {
      toast.error('Failed to save in Follow-Ups CRM');
    } else {
      toast.success('Saved to Follow-Up CRM successfully!');
    }
  };

  return (
    <ModalWrapper title="📲 Finalize & Send Quote to Customer (WhatsApp)" onClose={onClose} maxWidth="680px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        
        {/* Selected Seater Configuration Summary Table */}
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Layers size={16} color="#166534" /> Selected Seater & Set Configuration
            </h4>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f6e56', backgroundColor: '#dcfce7', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
              {boardLabel}
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', backgroundColor: 'white', borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '0.45rem 0.6rem' }}>Desk Configuration</th>
                  <th style={{ padding: '0.45rem 0.6rem', textAlign: 'center' }}>Sets</th>
                  <th style={{ padding: '0.45rem 0.6rem', textAlign: 'center' }}>Total Seats</th>
                  <th style={{ padding: '0.45rem 0.6rem', textAlign: 'center' }}>Lockers</th>
                </tr>
              </thead>
              <tbody>
                {calcResults.batchSeaters && calcResults.batchSeaters.length > 0 ? (
                  calcResults.batchSeaters.map((b, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.45rem 0.6rem', fontWeight: 600, color: '#1e293b' }}>
                        🪑 {b.seater}-Seater Desk Bench
                      </td>
                      <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#0f6e56' }}>
                        {b.sets} Sets
                      </td>
                      <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#2563eb' }}>
                        {b.seats} Seats
                      </td>
                      <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', color: '#64748b' }}>
                        {b.lockersPerSet > 0 ? `${b.lockersPerSet * b.sets} pcs (${b.lockersPerSet}/set)` : '—'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.45rem 0.6rem', fontWeight: 600, color: '#1e293b' }}>
                      🪑 {calcResults.S}-Seater Desk Bench
                    </td>
                    <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#0f6e56' }}>
                      {calcResults.N} Set{calcResults.N > 1 ? 's' : ''}
                    </td>
                    <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#2563eb' }}>
                      {calcResults.seatsAll} Seats
                    </td>
                    <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', color: '#64748b' }}>
                      {calcResults.lockersAll > 0 ? `${calcResults.lockersAll} pcs` : '—'}
                    </td>
                  </tr>
                )}
                {/* Total Row */}
                <tr style={{ backgroundColor: '#f0fdf4', fontWeight: 700, color: '#166534', borderTop: '2px solid #bbf7d0' }}>
                  <td style={{ padding: '0.45rem 0.6rem' }}>Total Summary</td>
                  <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center' }}>
                    {calcResults.batchSeaters ? calcResults.batchSeaters.reduce((a, b) => a + b.sets, 0) : calcResults.N} Sets
                  </td>
                  <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center', color: '#15803d' }}>
                    {calcResults.seatsAll} Seats
                  </td>
                  <td style={{ padding: '0.45rem 0.6rem', textAlign: 'center' }}>
                    {calcResults.lockersAll > 0 ? `${calcResults.lockersAll} Lockers` : '0'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Information Row */}
        <div style={{ backgroundColor: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>Customer Name *</label>
            <input
              type="text"
              list="cutting-customer-list"
              style={inputStyle}
              placeholder="e.g. Ramesh Kumar / School"
              value={customerName}
              onChange={(e) => handleCustomerSelect(e.target.value)}
            />
            <datalist id="cutting-customer-list">
              {customersList.map((c, i) => (
                <option key={i} value={c.cust_comp_name} />
              ))}
            </datalist>
          </div>
          <div>
            <label style={labelStyle}>WhatsApp Number *</label>
            <input
              type="tel"
              style={inputStyle}
              placeholder="10-digit mobile number"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={13} color="#e11d48" /> Location / Google Maps Link
              </span>
            </label>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'stretch' }}>
              <input
                type="text"
                style={{ ...inputStyle, flex: 1 }}
                placeholder="City ya Google Maps link paste karein..."
                value={customerLocation}
                onChange={(e) => setCustomerLocation(e.target.value)}
              />
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                title="Device ka current live GPS location daalein"
                style={{
                  padding: '0 0.65rem',
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  whiteSpace: 'nowrap'
                }}
              >
                <Navigation size={13} color="#3b82f6" /> GPS
              </button>
              {customerLocation && (
                <a
                  href={getGoogleMapsUrl(customerLocation)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Google Maps par test / check karein"
                  style={{
                    padding: '0 0.6rem',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #93c5fd',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#2563eb',
                    textDecoration: 'none'
                  }}
                >
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '3px' }}>
              💡 Tip: Google Maps se 'Share Link' paste kar sakte hain ya GPS button dabayein
            </div>
          </div>
        </div>

        {/* Pricing, Negotiation & Discount Grid */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0.9rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', margin: '0 0 0.75rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <DollarSign size={16} color="#0f6e56" /> Rate / Per Seat & Discount Controls
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
            {/* Rate Per Seat Custom Tweak */}
            <div>
              <label style={labelStyle}>Rate Per Seat (₹)</label>
              <input
                type="number"
                min="0"
                style={{ ...inputStyle, fontWeight: 700, color: '#0f6e56' }}
                value={ratePerSeat}
                onChange={(e) => setRatePerSeat(Number(e.target.value) || 0)}
              />
              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                Base calculated: ₹{initialRatePerSeat}
              </span>
            </div>

            {/* Extra Discount */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>Extra Discount</label>
                <div style={{ display: 'flex', gap: '0.2rem' }}>
                  <button
                    type="button"
                    onClick={() => setDiscountType('flat')}
                    style={{ padding: '0.1rem 0.35rem', fontSize: '0.68rem', borderRadius: '4px', border: '1px solid #cbd5e1', background: discountType === 'flat' ? '#0f6e56' : '#f8fafc', color: discountType === 'flat' ? 'white' : '#475569', cursor: 'pointer' }}
                  >
                    ₹ Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('perc')}
                    style={{ padding: '0.1rem 0.35rem', fontSize: '0.68rem', borderRadius: '4px', border: '1px solid #cbd5e1', background: discountType === 'perc' ? '#0f6e56' : '#f8fafc', color: discountType === 'perc' ? 'white' : '#475569', cursor: 'pointer' }}
                  >
                    %
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                style={inputStyle}
                placeholder={discountType === 'flat' ? '₹ Off' : '% Off'}
                value={discountVal || ''}
                onChange={(e) => setDiscountVal(Number(e.target.value) || 0)}
              />
            </div>

            {/* Advance % */}
            <div>
              <label style={labelStyle}>Advance %</label>
              <input
                type="number"
                min="0"
                max="100"
                style={inputStyle}
                value={advancePerc}
                onChange={(e) => setAdvancePerc(Number(e.target.value) || 0)}
              />
              <span style={{ fontSize: '0.7rem', color: '#2563eb' }}>
                Token: ₹{advanceAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Quick 1-Click Round Figure Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', paddingTop: '0.5rem', borderTop: '1px dashed #e2e8f0' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>1-Click Round Figure:</span>
            <button
              type="button"
              onClick={() => applyRounding(100)}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, color: '#334155' }}
            >
              Round to ₹100
            </button>
            <button
              type="button"
              onClick={() => applyRounding(500)}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, color: '#334155' }}
            >
              Round to ₹500
            </button>
            <button
              type="button"
              onClick={() => applyRounding(1000)}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, color: '#334155' }}
            >
              Round to ₹1,000
            </button>
          </div>
        </div>

        {/* Live Deal Summary & Owner Profit Health Card */}
        <div style={{ backgroundColor: isLoss ? '#fef2f2' : '#f0fdf4', border: `1px solid ${isLoss ? '#fecaca' : '#bbf7d0'}`, borderRadius: '10px', padding: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Customer Final Payable:</span>
            <strong style={{ fontSize: '1.35rem', color: '#0f172a' }}>₹{finalPayable.toLocaleString('en-IN')}</strong>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
              Price per Seat: <strong style={{ color: '#0f6e56' }}>₹{finalPricePerSeat} (Sell)</strong> / <strong style={{ color: '#b45309' }}>₹{Math.round(baseCost / seatsAll)} (Cost)</strong>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.75rem', color: isLoss ? '#dc2626' : '#166534', display: 'block', fontWeight: 600 }}>
              {isLoss ? '⚠️ Loss on Deal:' : '💰 Mera Margin (Profit):'}
            </span>
            <strong style={{ fontSize: '1.25rem', color: isLoss ? '#dc2626' : '#166534' }}>
              ₹{ownerProfit.toLocaleString('en-IN')}
            </strong>
            <span style={{ fontSize: '0.78rem', color: isLoss ? '#dc2626' : '#166534', display: 'block' }}>
              (₹{ownerProfitPerSeat} / seat)
            </span>
          </div>
        </div>

        {/* Custom Note input */}
        <div>
          <label style={labelStyle}>Extra Note for Customer (Optional)</label>
          <input
            type="text"
            style={inputStyle}
            placeholder="e.g. Includes front modesty panel & 2 years fabrication warranty"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
          />
        </div>

        {/* Message Preview */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>WhatsApp Message Preview (Customer View)</label>
            <button
              type="button"
              onClick={handleCopyText}
              style={{ background: 'none', border: 'none', color: '#6366f1', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />} {copied ? 'Copied!' : 'Copy Text'}
            </button>
          </div>
          <textarea
            rows={7}
            readOnly
            value={whatsappMessage}
            style={{ ...inputStyle, width: '100%', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.8rem', lineHeight: '1.4', backgroundColor: '#f8fafc' }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={handleSaveToFollowUps}
            disabled={savingFollowup}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', backgroundColor: '#eff6ff', border: '1px solid #93c5fd', borderRadius: '8px', color: '#1d4ed8', fontSize: '0.825rem', fontWeight: 700, cursor: savingFollowup ? 'not-allowed' : 'pointer' }}
            title="Save this quote to Follow-Up CRM pipeline"
          >
            <BookmarkPlus size={15} /> {savingFollowup ? 'Saving...' : 'Save to Follow-Up CRM'}
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '0.55rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: 'white', color: '#64748b', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendWhatsApp}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.25rem', backgroundColor: '#10b981', border: 'none', borderRadius: '8px', color: 'white', fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 8px rgba(16,185,129,0.2)' }}
            >
              <Send size={16} /> Send on WhatsApp
            </button>
          </div>
        </div>

      </div>
    </ModalWrapper>
  );
}
