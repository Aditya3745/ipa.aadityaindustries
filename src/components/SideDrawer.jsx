import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../supabase';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MODULES_CONFIG } from '../config/modules';
import { User, LogOut, ChevronRight, X, Search, ShieldCheck } from 'lucide-react';
import { inputStyle } from '../styles/formStyles';

const SideDrawer = ({ isOpen, onClose }) => {
  const [userProfile, setUserProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentModule = searchParams.get('module') || 'overview';

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserProfile(user);
      }
    };
    if (isOpen) {
      fetchUser();
    }
  }, [isOpen]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onClose();
    navigate('/admin');
  };

  const handleNavigate = (moduleId) => {
    setSearchParams({ module: moduleId });
    onClose();
  };

  const filteredModules = useMemo(() => {
    if (!searchQuery.trim()) return MODULES_CONFIG;
    return MODULES_CONFIG.filter(m => m.label.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery]);

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`drawer-backdrop ${isOpen ? 'open' : ''}`} 
        onClick={onClose}
      />
      
      {/* Side Drawer */}
      <div className={`side-drawer ${isOpen ? 'open' : ''}`}>
        
        {/* Drawer Header */}
        <div className="drawer-header" style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0f172a', color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img src="/logo.png" alt="Aaditya Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h2 style={{ fontSize: '1.05rem', margin: 0, fontWeight: 800, color: 'white' }}>Aaditya Industries</h2>
              <span style={{ fontSize: '0.675rem', color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px' }}>
                <ShieldCheck size={11} /> Enterprise ERP v2.0
              </span>
            </div>
          </div>
          <button onClick={onClose} className="icon-btn" style={{ color: 'white', background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
            <X size={22} />
          </button>
        </div>

        <div className="drawer-content" style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Admin Profile Card */}
          <div className="profile-card" style={{ backgroundColor: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="profile-avatar" style={{ backgroundColor: '#e1f5ee', color: '#0f6e56', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
              <User size={22} />
            </div>
            <div className="profile-info" style={{ flex: 1, minWidth: 0 }}>
              <div className="profile-greeting" style={{ fontSize: '0.725rem', color: '#64748b', fontWeight: 600 }}>Loggged in as</div>
              <div className="profile-name" style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>Admin Account</div>
              <div className="profile-email" style={{ fontSize: '0.725rem', color: '#64748b', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{userProfile?.email || 'admin@aadityaindustries.online'}</div>
            </div>
          </div>

          {/* Module Search Filter */}
          <div style={{ position: 'relative' }}>
            <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search module name..."
              style={{ ...inputStyle, paddingLeft: '2.2rem', marginBottom: 0, fontSize: '0.825rem', borderRadius: '8px', backgroundColor: '#f8fafc' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="modules-label" style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.05em' }}>MAIN ERP MODULES</div>

          {/* Modules List */}
          <div className="modules-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {filteredModules.map((mod) => {
              const IconComponent = mod.icon;
              const isActive = currentModule === mod.id;
              return (
                <div 
                  key={mod.id} 
                  className={`module-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavigate(mod.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: isActive ? '#0f6e56' : 'transparent',
                    color: isActive ? 'white' : '#334155',
                    cursor: 'pointer',
                    fontWeight: isActive ? 700 : 600,
                    fontSize: '0.875rem',
                    transition: 'all 0.15s'
                  }}
                >
                  <div className="module-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconComponent size={18} color={isActive ? 'white' : mod.color} />
                  </div>
                  <div className="module-label" style={{ flex: 1 }}>
                    {mod.label}
                  </div>
                  <ChevronRight size={16} color={isActive ? 'white' : "#cbd5e1"} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="drawer-footer" style={{ padding: '1rem 1.25rem', borderTop: '1px solid #e2e8f0' }}>
          <button onClick={handleLogout} className="logout-btn" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.65rem', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
            <LogOut size={16} /> Logout Admin Session
          </button>
        </div>
      </div>
    </>
  );
};

export default SideDrawer;
