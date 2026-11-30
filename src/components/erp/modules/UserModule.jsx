import React, { useState, useEffect } from 'react';
import { supabase } from '../../../supabase';
import { Plus, ShieldCheck, Smartphone, Laptop, Tablet, Monitor, RefreshCw, LogOut, Globe, Clock, MapPin, CheckCircle2 } from 'lucide-react';
import DataCard from '../../DataCard';
import ModalWrapper from '../../ModalWrapper';
import FormActions from '../../FormActions';
import { generateId, peekNextId } from '../../../utils/sequenceManager';
import { cardStyle, inputStyle, labelStyle, gridStyle3 } from '../../../styles/formStyles';
import { fetchDeviceSessions, terminateDeviceSession, getDeviceId } from '../../../utils/deviceTracker';
import toast from 'react-hot-toast';

export const UserModule = ({ users = [], setModalConfig, initialTab = 'users' }) => {
  const [activeTab, setActiveTab] = useState(initialTab); // 'users' | 'devices'
  const [deviceSessions, setDeviceSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const data = await fetchDeviceSessions();
      setDeviceSessions(data);
    } catch (err) {
      console.error('Failed to load device sessions', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleTerminateSession = async (deviceId, isCurrent) => {
    if (isCurrent) {
      if (!window.confirm("Are you sure you want to log out from this device?")) return;
    } else {
      if (!window.confirm("Are you sure you want to log out this remote device?")) return;
    }

    try {
      await terminateDeviceSession(deviceId);
      toast.success("Device session logged out successfully!");
      loadSessions();
    } catch (err) {
      console.error(err);
      toast.error("Failed to log out device.");
    }
  };

  const handleTerminateAllOthers = async () => {
    if (!window.confirm("Are you sure you want to log out all other devices? Only this current device will stay logged in.")) return;
    const currentId = getDeviceId();
    const otherDevices = deviceSessions.filter(s => s.device_id !== currentId && s.is_active);
    
    for (const dev of otherDevices) {
      await terminateDeviceSession(dev.device_id);
    }
    toast.success("All other device sessions logged out!");
    loadSessions();
  };

  const activeCount = deviceSessions.filter(s => s.is_active).length;

  const getDeviceIcon = (type = '') => {
    const t = (type || '').toLowerCase();
    if (t.includes('mobile') || t.includes('phone') || t.includes('android') || t.includes('ios')) {
      return <Smartphone size={24} color="#6366f1" />;
    }
    if (t.includes('tablet') || t.includes('ipad')) {
      return <Tablet size={24} color="#8b5cf6" />;
    }
    if (t.includes('desktop') || t.includes('pc') || t.includes('windows') || t.includes('mac')) {
      return <Laptop size={24} color="#3b82f6" />;
    }
    return <Monitor size={24} color="#64748b" />;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return dateStr;
    }
  };

  const filteredSessions = deviceSessions.filter(s => {
    const query = searchTerm.toLowerCase();
    return (
      (s.device_name || '').toLowerCase().includes(query) ||
      (s.user_identifier || '').toLowerCase().includes(query) ||
      (s.location || '').toLowerCase().includes(query) ||
      (s.ip_address || '').toLowerCase().includes(query)
    );
  });

  return (
    <div style={cardStyle}>
      {/* Header & Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'users' ? 'white' : 'none',
              color: activeTab === 'users' ? '#0f172a' : '#64748b',
              fontWeight: '600',
              fontSize: '0.875rem',
              cursor: 'pointer',
              boxShadow: activeTab === 'users' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            👥 System Users ({users.length})
          </button>
          <button
            onClick={() => { setActiveTab('devices'); loadSessions(); }}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'devices' ? 'white' : 'none',
              color: activeTab === 'devices' ? '#0f172a' : '#64748b',
              fontWeight: '600',
              fontSize: '0.875rem',
              cursor: 'pointer',
              boxShadow: activeTab === 'devices' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              transition: 'all 0.2s ease'
            }}
          >
            🔐 Login Devices
            <span style={{ background: activeCount > 0 ? '#10b981' : '#94a3b8', color: 'white', padding: '2px 7px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 'bold' }}>
              {activeCount} Active
            </span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {activeTab === 'users' ? (
            <button
              onClick={() => setModalConfig({ isOpen: true, type: 'user' })}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              <Plus size={16} /> Add User
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={loadSessions}
                disabled={loadingSessions}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', background: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}
                title="Refresh sessions"
              >
                <RefreshCw size={15} className={loadingSessions ? 'spin-animation' : ''} /> Refresh
              </button>
              {activeCount > 1 && (
                <button
                  onClick={handleTerminateAllOthers}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}
                >
                  <LogOut size={15} /> Log Out Other Devices
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Tab 1: System Users List */}
      {activeTab === 'users' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
            {users.map((u, idx) => (
              <DataCard
                key={u.user_id || idx}
                index={idx}
                icon={ShieldCheck}
                iconColor="#f59e0b"
                title={u.username}
                subtitle={u.user_id}
                status={u.role}
                details={[
                  { label: 'Full Name', value: u.full_name || '—' },
                  { label: 'Email', value: u.email || '—' },
                  { label: 'Phone', value: u.phone || '—' }
                ]}
              />
            ))}
          </div>
          {users.length === 0 && <p style={{ padding: '1rem', color: '#64748b' }}>No users found.</p>}
        </>
      )}

      {/* Tab 2: Login Devices & Active Sessions */}
      {activeTab === 'devices' && (
        <div>
          {/* Search Box */}
          <div style={{ marginBottom: '1.25rem' }}>
            <input
              type="text"
              placeholder="🔍 Search by device name, user, IP, or location..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ width: '100%', maxWidth: '450px', padding: '0.65rem 1rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.25rem' }}>
            {filteredSessions.map((session, idx) => {
              const isCurrent = session.is_current_device;
              const isActive = session.is_active;

              return (
                <div
                  key={session.id || session.device_id || idx}
                  style={{
                    background: isCurrent ? 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)' : '#ffffff',
                    border: isCurrent ? '2px solid #22c55e' : '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: isCurrent ? '0 4px 16px rgba(34, 197, 94, 0.15)' : '0 2px 8px rgba(0,0,0,0.04)',
                    position: 'relative',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {/* Top Bar: Icon + Title + Status */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: isCurrent ? '#dcfce7' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {getDeviceIcon(session.device_type || session.device_name)}
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#0f172a', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          {session.device_name || 'Unknown Device'}
                        </h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {session.user_identifier || 'Admin User'}
                        </span>
                      </div>
                    </div>

                    {/* Status Badge */}
                    {isCurrent ? (
                      <span style={{ background: '#22c55e', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.3rem', boxShadow: '0 2px 6px rgba(34,197,94,0.3)' }}>
                        <CheckCircle2 size={12} /> This Device
                      </span>
                    ) : isActive ? (
                      <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '3px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: '600' }}>
                        🟢 Active
                      </span>
                    ) : (
                      <span style={{ background: '#f1f5f9', color: '#64748b', padding: '3px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: '600' }}>
                        ⚪ Logged Out
                      </span>
                    )}
                  </div>

                  {/* Device Info Rows */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.825rem', color: '#334155', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MapPin size={14} color="#64748b" />
                      <span><strong>Location:</strong> {session.location || 'India'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Globe size={14} color="#64748b" />
                      <span><strong>IP Address:</strong> <code style={{ background: '#f1f5f9', padding: '2px 5px', borderRadius: '4px', fontSize: '0.75rem' }}>{session.ip_address || 'Direct'}</code></span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={14} color="#64748b" />
                      <span><strong>Login Time:</strong> {formatDate(session.login_time)}</span>
                    </div>

                    {session.screen_resolution && (
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        Screen: {session.screen_resolution} • OS: {session.os || 'Standard'}
                      </div>
                    )}
                  </div>

                  {/* Bottom Action */}
                  <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                    {isCurrent ? (
                      <button
                        onClick={() => handleTerminateSession(session.device_id, true)}
                        style={{ padding: '0.4rem 0.8rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <LogOut size={13} /> Log Out Here
                      </button>
                    ) : isActive ? (
                      <button
                        onClick={() => handleTerminateSession(session.device_id, false)}
                        style={{ padding: '0.4rem 0.8rem', background: '#fff1f2', color: '#e11d48', border: '1px solid #fecdd3', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <LogOut size={13} /> Log Out This Device
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' }}>Session Terminated</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSessions.length === 0 && (
            <p style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No device login sessions found.</p>
          )}
        </div>
      )}
    </div>
  );
};


export const UserModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({ 
    username: '', 
    password: '', 
    role: 'Staff', 
    full_name: '',
    email: '',
    phone: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userIdPreview, setUserIdPreview] = useState('AIND/USR/...');

  useEffect(() => {
    peekNextId('USER_ID', 'AIND/USR/').then(setUserIdPreview);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const userId = await generateId('USER_ID', 'AIND/USR/');
      const { error } = await supabase.from('users').insert([{ user_id: userId, ...formData }]);
      if (error) throw error;

      toast.success("User added successfully!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to add user: " + (err.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalWrapper title="Add System User" onClose={onClose} maxWidth="750px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>User ID (Auto):</label>
            <input type="text" style={{ ...inputStyle, backgroundColor: '#f8fafc', color: '#64748b' }} value={userIdPreview} disabled />
          </div>
          <div>
            <label style={labelStyle}>Username *:</label>
            <input
              type="text"
              style={inputStyle}
              required
              value={formData.username}
              onChange={e => setFormData({ ...formData, username: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Password *:</label>
            <input
              type="password"
              style={inputStyle}
              required
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
        </div>

        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Full Name:</label>
            <input
              type="text"
              style={inputStyle}
              value={formData.full_name}
              onChange={e => setFormData({ ...formData, full_name: e.target.value })}
            />
          </div>
          <div>
            <label style={labelStyle}>Role *:</label>
            <select
              style={inputStyle}
              required
              value={formData.role}
              onChange={e => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="Admin">Admin</option>
              <option value="Manager">Manager</option>
              <option value="Staff">Staff</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Email:</label>
            <input
              type="email"
              style={inputStyle}
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
        </div>

        <div style={gridStyle3}>
          <div>
            <label style={labelStyle}>Phone:</label>
            <input
              type="text"
              style={inputStyle}
              value={formData.phone}
              onChange={e => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
        </div>

        <FormActions onClose={onClose} isSubmitting={isSubmitting} label="Save User" />
      </form>
    </ModalWrapper>
  );
};

export default UserModule;
