import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Share2, Box, Image as ImageIcon, ChevronLeft, ChevronRight, Eye, EyeOff, MessageSquare, Phone, Tag, ShieldCheck, AlertTriangle } from 'lucide-react';
import { shareProduct } from '../utils/shareUtils';
import { CATALOG_BG_MAP } from './ProductCard';
import toast from 'react-hot-toast';

const ProductDetailModal = ({ product, suppliers = [], onClose, imageBg = 'studio' }) => {
  const [viewMode, setViewMode] = useState('image');
  const [isSharing, setIsSharing] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showSupplierDetails, setShowSupplierDetails] = useState(false);

  if (!product) return null;

  const handleShare = async () => {
    setIsSharing(true);
    await shareProduct(product);
    setIsSharing(false);
  };

  const handleWhatsAppShare = () => {
    const text = `*${product.title || product.product_name}*\n` +
      `Price: ₹${Number(product.selling_rate || 0).toLocaleString('en-IN')} / ${product.unit || 'Pcs'}\n` +
      (product.description ? `Description: ${product.description}\n` : '') +
      `Catalog Ref: https://ipa.aadityaindustries.online`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const displayTitle = product.title || product.product_name || 'Product';
  const displayImages = product.images || (product.image_url ? [product.image_url] : []);
  const bgConfig = CATALOG_BG_MAP[imageBg] || CATALOG_BG_MAP.studio;
  const currentImageSrc = displayImages && displayImages.length > 0 ? displayImages[currentImageIndex] : 'https://placehold.co/600x400?text=No+Image';

  // Resolve assigned supplier
  const supplierObj = product.suppliers || (suppliers || []).find(s => s.supplier_id === product.supplier_id);
  const supplierName = supplierObj?.supp_comp_name || product.supplier_name || (product.supplier_id ? `ID: ${product.supplier_id}` : 'Not Assigned');
  const supplierPhone = supplierObj?.supp_comp_no || supplierObj?.supp_comp_person_no;
  
  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  const stockCount = product.stock_count ?? 0;
  const isOutOfStock = stockCount <= 0;
  const isLowStock = stockCount > 0 && stockCount <= (product.reorder_level || 5);

  const modalContent = (
    <AnimatePresence>
      <motion.div
        key="modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
        }}
        onClick={onClose}
      >
        <motion.div
          key="modal-content"
          initial={{ scale: 0.95, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, y: 20, opacity: 0 }}
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '640px',
            maxHeight: '90vh',
            overflowY: 'auto',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #e2e8f0'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800', color: '#0f172a' }}>{displayTitle}</h2>
                {product.product_id && (
                  <span style={{ fontSize: '0.7rem', color: '#0369a1', backgroundColor: '#e0f2fe', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                    {product.product_id}
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                onClick={handleWhatsAppShare}
                style={{
                  background: '#25D366',
                  color: 'white',
                  border: 'none',
                  borderRadius: '20px',
                  padding: '0.4rem 0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(37, 211, 102, 0.3)'
                }}
                title="Share on WhatsApp"
              >
                <MessageSquare size={15} /> Share
              </button>
              <button 
                onClick={handleShare}
                disabled={isSharing}
                style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', color: 'var(--primary)' }}
                title="System Share"
              >
                <Share2 size={18} />
              </button>
              <button 
                onClick={onClose}
                style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', color: '#64748b' }}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Image / 3D Area with Studio Backdrop */}
          <div style={{ position: 'relative', width: '100%', height: '300px', background: bgConfig.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {/* Ambient Glow */}
            {currentImageSrc && !currentImageSrc.includes('placehold') && (
              <div 
                style={{
                  position: 'absolute',
                  inset: '10%',
                  backgroundImage: `url(${currentImageSrc})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: 'blur(28px)',
                  opacity: imageBg === 'slate' ? 0.35 : 0.15,
                  transform: 'scale(1.2)',
                  pointerEvents: 'none',
                  zIndex: 1
                }} 
              />
            )}

            {/* Studio Floor Pedestal Shadow */}
            {bgConfig.shadow && (
              <div style={{
                position: 'absolute',
                bottom: '12px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '65%',
                height: '16px',
                background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0) 70%)',
                borderRadius: '50%',
                pointerEvents: 'none',
                zIndex: 1
              }} />
            )}

            {product.model_3d_url && (
              <div style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 11 }}>
                <button
                  onClick={() => setViewMode(prev => prev === 'image' ? '3d' : 'image')}
                  style={{
                    background: 'rgba(255,255,255,0.95)',
                    border: '1px solid #cbd5e1',
                    borderRadius: '20px',
                    padding: '0.35rem 0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 'bold',
                    color: 'var(--primary)',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                >
                  {viewMode === 'image' ? <><Box size={16} /> 3D View</> : <><ImageIcon size={16} /> Image View</>}
                </button>
              </div>
            )}

            {viewMode === '3d' && product.model_3d_url ? (
              <model-viewer
                src={product.model_3d_url}
                auto-rotate
                camera-controls
                style={{ width: '100%', height: '100%', zIndex: 3 }}
              ></model-viewer>
            ) : (
              <>
                <AnimatePresence mode="wait">
                  <motion.img 
                    key={currentImageIndex}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    src={currentImageSrc} 
                    alt={`${displayTitle} - ${currentImageIndex + 1}`} 
                    style={{ 
                      width: '100%', 
                      height: '100%', 
                      objectFit: 'contain',
                      padding: '1rem',
                      zIndex: 3,
                      filter: imageBg === 'slate' ? 'drop-shadow(0 10px 20px rgba(0,0,0,0.4))' : 'drop-shadow(0 4px 10px rgba(0,0,0,0.08))'
                    }}
                  />
                </AnimatePresence>

                {displayImages.length > 1 && (
                  <>
                    <button 
                      onClick={prevImage}
                      style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                    >
                      <ChevronLeft size={24} />
                    </button>
                    <button 
                      onClick={nextImage}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                    >
                      <ChevronRight size={24} />
                    </button>
                    <div style={{ position: 'absolute', bottom: '10px', left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: '6px' }}>
                      {displayImages.map((_, idx) => (
                        <div 
                          key={idx}
                          style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: idx === currentImageIndex ? 'var(--primary)' : 'rgba(0,0,0,0.2)', transition: 'background-color 0.2s' }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* Pricing Highlight Banner */}
          <div style={{ backgroundColor: '#f0fdf4', borderBottom: '1px solid #bbf7d0', padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', tracking: '0.05em', color: '#166534', fontWeight: 'bold' }}>Selling Price</span>
              <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#15803d' }}>
                ₹{Number(product.selling_rate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                <span style={{ fontSize: '0.85rem', fontWeight: 'normal', color: '#166534', marginLeft: '4px' }}>/ {product.unit || 'Pcs'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: isOutOfStock ? '#fef2f2' : isLowStock ? '#fffbeb' : '#f0fdf4',
                color: isOutOfStock ? '#ef4444' : isLowStock ? '#d97706' : '#16a34a',
                border: `1px solid ${isOutOfStock ? '#fca5a5' : isLowStock ? '#fde68a' : '#86efac'}`
              }}>
                {isOutOfStock ? <AlertTriangle size={14} /> : <ShieldCheck size={14} />}
                {isOutOfStock ? 'Out of Stock' : isLowStock ? `Low Stock (${stockCount})` : `In Stock (${stockCount})`}
              </span>
            </div>
          </div>

          {/* Details & Specifications Area */}
          <div style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {product.category && (
                <span style={{ padding: '4px 12px', backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '16px', fontSize: '0.8rem', fontWeight: '700' }}>
                  Category: {product.category}
                </span>
              )}
              {product.product_type && (
                <span style={{ padding: '4px 12px', backgroundColor: '#e0f2fe', color: '#0369a1', borderRadius: '16px', fontSize: '0.8rem', fontWeight: '700' }}>
                  Type: {product.product_type}
                </span>
              )}
            </div>
            
            {product.description && (
              <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.25rem', backgroundColor: '#f8fafc', padding: '0.85rem', borderRadius: '8px', borderLeft: '3px solid var(--primary)' }}>
                {product.description}
              </p>
            )}

            {/* Specifications Card */}
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 'bold', fontSize: '0.9rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Tag size={16} color="var(--primary)" /> Specifications & Details
              </div>
              
              <div style={{ padding: '0.75rem 1rem', display: 'grid', gridTemplateColumns: '1fr', gap: '0.65rem', fontSize: '0.875rem' }}>
                {/* Protected Supplier Row */}
                <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Assigned Vendor:</span>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ color: showSupplierDetails ? '#0f172a' : '#94a3b8', fontWeight: showSupplierDetails ? 'bold' : '500' }}>
                      {showSupplierDetails ? `${supplierName} ${supplierPhone ? `(${supplierPhone})` : ''}` : '•••••••• (Protected)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSupplierDetails(!showSupplierDetails)}
                      style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '2px 8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: '#475569', fontWeight: '600' }}
                    >
                      {showSupplierDetails ? <><EyeOff size={13} /> Hide</> : <><Eye size={13} /> View</>}
                    </button>

                    {showSupplierDetails && supplierPhone && (
                      <div style={{ display: 'flex', gap: '0.35rem', marginLeft: 'auto' }}>
                        <a 
                          href={`tel:${supplierPhone}`}
                          style={{ padding: '3px 8px', backgroundColor: '#e0f2fe', color: '#0284c7', borderRadius: '6px', textDecoration: 'none', fontSize: '0.75rem', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                        >
                          <Phone size={12} /> Call
                        </a>
                        <a 
                          href={`https://wa.me/91${supplierPhone.replace(/\D/g,'')}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ padding: '3px 8px', backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '6px', textDecoration: 'none', fontSize: '0.75rem', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                        >
                          <MessageSquare size={12} /> WA
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {product.hsn_code && (
                  <div style={{ display: 'flex', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>HSN Code:</span>
                    <span style={{ flex: 1, color: '#334155', fontWeight: '600' }}>{product.hsn_code}</span>
                  </div>
                )}

                {product.materials && (
                  <div style={{ display: 'flex', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Materials:</span>
                    <span style={{ flex: 1, color: '#334155' }}>{product.materials}</span>
                  </div>
                )}

                {product.dimensions && (
                  <div style={{ display: 'flex', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Dimensions:</span>
                    <span style={{ flex: 1, color: '#334155' }}>{product.dimensions}</span>
                  </div>
                )}

                {product.weight_capacity && (
                  <div style={{ display: 'flex', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Weight Cap:</span>
                    <span style={{ flex: 1, color: '#334155' }}>{product.weight_capacity}</span>
                  </div>
                )}

                {product.colors && (
                  <div style={{ display: 'flex', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.5rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Colors:</span>
                    <span style={{ flex: 1, color: '#334155' }}>{product.colors}</span>
                  </div>
                )}

                {product.reorder_level !== undefined && product.reorder_level !== null && (
                  <div style={{ display: 'flex', paddingTop: '0.2rem' }}>
                    <span style={{ width: '130px', fontWeight: '600', color: '#64748b' }}>Reorder Level:</span>
                    <span style={{ flex: 1, color: '#334155', fontWeight: '600' }}>{product.reorder_level} {product.unit || 'units'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default ProductDetailModal;
