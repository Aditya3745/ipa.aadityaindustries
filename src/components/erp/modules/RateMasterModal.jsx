import React, { useState, useEffect } from 'react';
import ModalWrapper from '../../ModalWrapper';
import { inputStyle, labelStyle } from '../../../styles/formStyles';
import { Settings, Save, RotateCcw, ShieldCheck, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchMasterRates,
  saveMasterRates,
  DEFAULT_RATE_MASTER,
  getCachedRateMaster
} from '../../../utils/rateSettingsService';

export default function RateMasterModal({ onClose, onRatesUpdated }) {
  const [rates, setRates] = useState(getCachedRateMaster());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchMasterRates().then((data) => {
      if (isMounted) {
        setRates(data);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (field, value) => {
    setRates((prev) => ({
      ...prev,
      [field]: field === 'marginType' ? value : (Number(value) || 0)
    }));
  };

  const handleResetDefaults = () => {
    setRates(DEFAULT_RATE_MASTER);
    toast.success('Reset values to system factory defaults');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = await saveMasterRates(rates);
    setSaving(false);

    if (result.success) {
      toast.success('Master rates updated and synced to Cloud!');
      if (onRatesUpdated) {
        onRatesUpdated(result.rates);
      }
      onClose();
    } else {
      toast.success('Rates saved to local storage (Cloud offline)');
      if (onRatesUpdated) {
        onRatesUpdated(result.rates);
      }
      onClose();
    }
  };

  const sectionCardStyle = {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  };

  const sectionTitleStyle = {
    fontSize: '0.875rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem'
  };

  return (
    <ModalWrapper title="⚙️ Centralized Rate Master (Admin Settings)" onClose={onClose} maxWidth="600px">
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.75rem', fontSize: '0.8rem', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={18} color="#2563eb" style={{ flexShrink: 0 }} />
          <span>
            Yahan badle gaye rates <strong>sab users aur devices</strong> par instantly apply honge bina kisi code edit ke.
          </span>
        </div>

        {/* Section 1: Board Material Rates */}
        <div style={sectionCardStyle}>
          <h4 style={sectionTitleStyle}>🪵 Raw Material Board Rates (Per Sq. Ft)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Baggas Board (₹ / sq ft)</label>
              <input
                type="number"
                step="any"
                min="0"
                style={inputStyle}
                value={rates.baggas}
                onChange={(e) => handleChange('baggas', e.target.value)}
                required
              />
            </div>
            <div>
              <label style={labelStyle}>MDF Board (₹ / sq ft)</label>
              <input
                type="number"
                step="any"
                min="0"
                style={inputStyle}
                value={rates.mdf}
                onChange={(e) => handleChange('mdf', e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {/* Section 2: Labour & Extra Material */}
        <div style={sectionCardStyle}>
          <h4 style={sectionTitleStyle}>🔨 Labour & Extra Material Cost</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Labour per Seat (₹)</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={rates.labourSeat}
                onChange={(e) => handleChange('labourSeat', e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Labour per Locker (₹)</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={rates.labourLocker}
                onChange={(e) => handleChange('labourLocker', e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Extra Material per Seat (₹)</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={rates.extraSeat}
                onChange={(e) => handleChange('extraSeat', e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Extra Material per Locker (₹)</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={rates.extraLocker}
                onChange={(e) => handleChange('extraLocker', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Commercial & Profit Margins */}
        <div style={sectionCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h4 style={sectionTitleStyle}>💰 Commercial & Profit Margins</h4>
            <div style={{ display: 'flex', gap: '0.25rem', background: '#e2e8f0', padding: '2px', borderRadius: '6px' }}>
              <button
                type="button"
                onClick={() => handleChange('marginType', 'percent')}
                style={{
                  padding: '0.2rem 0.55rem',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: rates.marginType !== 'rate' ? '#0f6e56' : 'transparent',
                  color: rates.marginType !== 'rate' ? 'white' : '#475569',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                % Percentage
              </button>
              <button
                type="button"
                onClick={() => handleChange('marginType', 'rate')}
                style={{
                  padding: '0.2rem 0.55rem',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: rates.marginType === 'rate' ? '#0f6e56' : 'transparent',
                  color: rates.marginType === 'rate' ? 'white' : '#475569',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ₹ Rate / Seat
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
            {rates.marginType === 'rate' ? (
              <div>
                <label style={labelStyle}>Default Margin (₹ / Seat)</label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  style={{ ...inputStyle, borderColor: '#86efac', fontWeight: 700 }}
                  value={rates.marginRate ?? 500}
                  onChange={(e) => handleChange('marginRate', e.target.value)}
                />
              </div>
            ) : (
              <div>
                <label style={labelStyle}>Default Margin %</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  style={{ ...inputStyle, borderColor: '#86efac', fontWeight: 700 }}
                  value={rates.margin}
                  onChange={(e) => handleChange('margin', e.target.value)}
                />
              </div>
            )}
            <div>
              <label style={labelStyle}>Default GST %</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={rates.gst}
                onChange={(e) => handleChange('gst', e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Default Advance %</label>
              <input
                type="number"
                min="0"
                max="100"
                style={inputStyle}
                value={rates.advance}
                onChange={(e) => handleChange('advance', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={handleResetDefaults}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.6rem 0.9rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#475569', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
          >
            <RotateCcw size={15} /> Reset Defaults
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '0.6rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: 'white', color: '#64748b', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.25rem', backgroundColor: '#0f6e56', border: 'none', borderRadius: '8px', color: 'white', fontSize: '0.85rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer' }}
            >
              <Save size={16} /> {saving ? 'Saving to Cloud...' : 'Save Master Rates'}
            </button>
          </div>
        </div>
      </form>
    </ModalWrapper>
  );
}
