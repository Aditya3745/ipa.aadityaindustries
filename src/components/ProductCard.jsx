import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Box, Image, Edit2, Share2, Check, MessageSquare } from 'lucide-react';

import styles from './ProductCard.module.css';
import { shareProduct } from '../utils/shareUtils';

const ProductCard = ({ 
  title, 
  description, 
  images, 
  category, 
  badge, 
  materials, 
  dimensions, 
  weight_capacity, 
  colors, 
  index = 0, 
  stock_count, 
  model_3d_url, 
  onEdit, 
  onClick, 
  productData,
  isSelected,
  onToggleSelect,
  isSelectionMode,
  isCompact = false,
  layoutMode = 'grid',
  showErpRates = false
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showSpecs, setShowSpecs] = useState(false);
  const [viewMode, setViewMode] = useState('image');
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    if (model_3d_url && viewMode === '3d') {
      import('@google/model-viewer').catch(err => console.error('Failed to load model viewer', err));
    }
  }, [model_3d_url, viewMode]);

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % (images?.length || 1));
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? (images?.length || 1) - 1 : prev - 1));
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    if (productData) {
      setIsSharing(true);
      await shareProduct(productData);
      setIsSharing(false);
    }
  };

  const handleWhatsAppQuickShare = (e) => {
    e.stopPropagation();
    const prodName = title || productData?.product_name || 'Product';
    const rateVal = Number(productData?.selling_rate || productData?.price || 0);
    const rate = rateVal > 0 ? `₹${rateVal.toLocaleString('en-IN')}` : '';
    const text = `Namaste ji 🙏\nAaditya Industries ki taraf se product details:\n\n` +
      `📦 *${prodName}*\n` +
      (rate ? `💰 Price: *${rate} / ${productData?.unit || 'Piece'}*\n` : '') +
      (materials ? `• Materials: ${materials}\n` : '') +
      (dimensions ? `• Dimensions: ${dimensions}\n` : '') +
      `Kripya reply karke query ya order confirm karein. Dhanyawad!\n*Aaditya Industries*`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCardClick = (e) => {
    if (isSelectionMode && onToggleSelect) {
      onToggleSelect();
    } else if (onClick) {
      onClick(e);
    }
  };

  const sellingRate = productData?.selling_rate !== undefined && productData?.selling_rate !== null && Number(productData.selling_rate) > 0
    ? Number(productData.selling_rate)
    : (productData?.price && Number(productData.price) > 0 ? Number(productData.price) : null);
  const purchaseRate = productData?.purchase_rate !== undefined && productData?.purchase_rate !== null && Number(productData.purchase_rate) > 0
    ? Number(productData.purchase_rate)
    : null;
  const isList = layoutMode === 'list';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.3, delay: Math.min(0.2, index * 0.03) }}
      className={`${styles.card} ${isCompact ? styles.compactCard : ''} ${isList ? styles.listCard : ''}`}
      onClick={handleCardClick}
      style={{ 
        cursor: 'pointer',
        border: isSelected ? '2px solid #6366f1' : '1px solid rgba(226, 232, 240, 0.9)',
        boxShadow: isSelected ? '0 0 16px rgba(99, 102, 241, 0.25)' : undefined,
        transform: isSelected ? 'translateY(-2px)' : undefined,
        transition: 'all 0.2s ease',
        position: 'relative'
      }}
    >
      <div 
        className={styles.imageContainer} 
        style={{ position: 'relative' }}
      >
        {onToggleSelect && (
          <div 
            onClick={(e) => { e.stopPropagation(); onToggleSelect(); }}
            style={{
              position: 'absolute',
              top: '10px',
              left: '10px',
              zIndex: 25,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isSelected ? '#6366f1' : 'rgba(255, 255, 255, 0.95)',
              color: isSelected ? 'white' : '#64748b',
              border: isSelected ? 'none' : '2px solid #cbd5e1',
              borderRadius: '8px',
              width: '28px',
              height: '28px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
              transition: 'all 0.2s ease'
            }}
            title={isSelected ? "Deselect" : "Select"}
          >
            {isSelected && <Check size={18} strokeWidth={3} />}
          </div>
        )}

        {showErpRates && sellingRate !== null ? (
          <div style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            background: '#0f6e56',
            color: 'white',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: '800',
            zIndex: 10,
            boxShadow: '0 2px 6px rgba(15,110,86,0.3)'
          }}>
            ₹{sellingRate.toLocaleString('en-IN')}
          </div>
        ) : badge && (
          <div style={{ position: 'absolute', top: '10px', right: '10px', background: 'var(--primary)', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold', zIndex: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            {badge}
          </div>
        )}

        {category && !isSelectionMode && (
          <div style={{
            position: 'absolute',
            top: '10px',
            left: onToggleSelect ? '46px' : '10px',
            background: 'rgba(255,255,255,0.92)',
            color: 'var(--text-primary)',
            padding: '3px 8px',
            borderRadius: '4px',
            fontSize: '0.72rem',
            fontWeight: '600',
            zIndex: 10,
            maxWidth: '52%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
          }}>
            {category}
          </div>
        )}

        {stock_count !== undefined && stock_count !== null && (
          <div style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            background: stock_count > 10 ? '#10b981' : stock_count > 0 ? '#f59e0b' : (showErpRates ? '#ef4444' : '#64748b'),
            color: 'white',
            padding: '3px 8px',
            borderRadius: '4px',
            fontSize: '0.72rem',
            fontWeight: '700',
            zIndex: 10,
            boxShadow: '0 1px 4px rgba(0,0,0,0.15)'
          }}>
            {showErpRates
              ? (stock_count > 10 ? `In Stock (${stock_count})` : stock_count > 0 ? `Low Stock (${stock_count})` : 'Out of Stock (0)')
              : (stock_count > 10 ? 'In Stock' : stock_count > 0 ? 'Low Stock' : 'Made to Order')}
          </div>
        )}

        {model_3d_url && (
          <div style={{ position: 'absolute', top: '10px', right: (showErpRates && sellingRate !== null) || badge ? '92px' : '10px', zIndex: 11 }}>
            <button
              onClick={(e) => { e.stopPropagation(); setViewMode(prev => prev === 'image' ? '3d' : 'image'); }}
              style={{
                background: 'rgba(255,255,255,0.9)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
              title={viewMode === 'image' ? 'View 3D Model' : 'View Image'}
            >
              {viewMode === 'image' ? <Box size={16} color="var(--primary)" /> : <Image size={16} color="var(--primary)" />}
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {viewMode === '3d' && model_3d_url ? (
            <motion.div
              key="3d-viewer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ width: '100%', height: '100%', backgroundColor: '#f1f5f9' }}
              onClick={(e) => e.stopPropagation()}
            >
              <model-viewer
                src={model_3d_url}
                auto-rotate
                camera-controls
                style={{ width: '100%', height: '100%' }}
              ></model-viewer>
            </motion.div>
          ) : (
            <motion.img
              key={currentImageIndex}
              src={images && images.length > 0 ? images[currentImageIndex] : 'https://placehold.co/400x300?text=No+Image'}
              alt={`${title} view ${currentImageIndex + 1}`}
              loading="lazy"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className={styles.productImage}
            />
          )}
        </AnimatePresence>

        {viewMode === 'image' && images && images.length > 1 && (
          <div className={styles.controls}>
            <button onClick={prevImage} className={styles.controlButton}>
              <ChevronLeft size={16} />
            </button>
            <div className={styles.dots}>
              {images.map((_, idx) => (
                <div
                  key={idx}
                  className={`${styles.dot} ${idx === currentImageIndex ? styles.dotActive : styles.dotInactive}`}
                />
              ))}
            </div>
            <button onClick={nextImage} className={styles.controlButton}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div className={styles.details}>
        {showErpRates && productData?.product_id && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', color: '#64748b', marginBottom: '0.2rem', fontWeight: 600 }}>
            <span>{productData.product_id}</span>
            {productData.hsn_code && <span>HSN: {productData.hsn_code}</span>}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.35rem' }}>
          <h3 className={styles.title} style={{ marginBottom: '0.4rem', flex: 1 }}>{title}</h3>
          <div style={{ display: 'flex', gap: '0.2rem', flexShrink: 0 }}>
            {showErpRates && (
              <button
                onClick={handleWhatsAppQuickShare}
                style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', cursor: 'pointer', color: '#10b981', padding: '4px 6px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
                title="Quick WhatsApp Share"
              >
                <MessageSquare size={14} />
              </button>
            )}
            <button
              onClick={handleShare}
              disabled={isSharing}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px' }}
              title="Share"
            >
              <Share2 size={16} />
            </button>
            {onEdit && (
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }}
                title="Edit"
              >
                <Edit2 size={16} />
              </button>
            )}
          </div>
        </div>

        {!showSpecs ? (
          <>
            <p className={styles.description}>{description}</p>
            {(materials || dimensions || weight_capacity || colors) && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem' }}>
                <button onClick={(e) => { e.stopPropagation(); setShowSpecs(true); }} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', padding: '0.45rem 0.75rem', borderRadius: '6px', fontWeight: '600', fontSize: '0.78rem', cursor: 'pointer', flex: 1 }}>Specs</button>
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: '0.8rem', marginBottom: '0.5rem', background: '#f8fafc', padding: '0.75rem', borderRadius: '6px' }}>
            <h4 style={{ margin: '0 0 0.4rem 0', fontSize: '0.82rem' }}>Specifications</h4>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)' }}>
              {materials && <li><strong>Materials:</strong> {materials}</li>}
              {dimensions && <li><strong>Dimensions:</strong> {dimensions}</li>}
              {weight_capacity && <li><strong>Capacity:</strong> {weight_capacity}</li>}
              {colors && <li><strong>Colors:</strong> {colors}</li>}
            </ul>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem' }}>
              <button onClick={(e) => { e.stopPropagation(); setShowSpecs(false); }} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', padding: '0.45rem 0.75rem', borderRadius: '6px', fontWeight: '600', fontSize: '0.78rem', cursor: 'pointer', flex: 1 }}>Description</button>
            </div>
          </div>
        )}

        {showErpRates && (
          <div style={{
            marginTop: '0.75rem',
            paddingTop: '0.6rem',
            borderTop: '1px dashed #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap'
          }}>
            <div>
              <span style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', fontWeight: 600 }}>SELL RATE</span>
              <span style={{ fontSize: '0.95rem', fontWeight: 800, color: sellingRate !== null ? '#0f6e56' : '#64748b' }}>
                {sellingRate !== null ? `₹${sellingRate.toLocaleString('en-IN')}` : 'On Request'}
                <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#64748b' }}> / {productData?.unit || 'Piece'}</span>
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', fontWeight: 600 }}>BUY / COST</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
                {purchaseRate !== null ? `₹${purchaseRate.toLocaleString('en-IN')}` : '—'}
              </span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;
