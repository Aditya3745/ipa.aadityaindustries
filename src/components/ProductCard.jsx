import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Box, Image, Edit2, Share2, Check, MessageSquare, Tag, CheckCircle2, AlertCircle } from 'lucide-react';

import styles from './ProductCard.module.css';
import { shareProduct } from '../utils/shareUtils';
import toast from 'react-hot-toast';

export const CATALOG_BG_MAP = {
  studio: {
    name: 'Studio Spotlight',
    icon: '🌟',
    bg: 'radial-gradient(circle at 50% 40%, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)',
    shadow: true,
    darkText: true
  },
  white: {
    name: 'Clean White',
    icon: '⚪',
    bg: '#ffffff',
    shadow: true,
    darkText: true
  },
  warm: {
    name: 'Warm Showroom',
    icon: '🛋️',
    bg: 'linear-gradient(180deg, #fefaf4 0%, #f4ede2 100%)',
    shadow: true,
    darkText: true
  },
  emerald: {
    name: 'Brand Mint',
    icon: '🌿',
    bg: 'radial-gradient(circle at 50% 40%, #f0fdf4 0%, #dcfce7 100%)',
    shadow: true,
    darkText: true
  },
  slate: {
    name: 'Luxury Dark',
    icon: '🖤',
    bg: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
    shadow: false,
    darkText: false
  },
  minimal: {
    name: 'Soft Grey',
    icon: '🌫️',
    bg: '#f8fafc',
    shadow: true,
    darkText: true
  }
};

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
  index, 
  stock_count, 
  model_3d_url, 
  onEdit, 
  onClick, 
  productData,
  isSelected,
  onToggleSelect,
  isSelectionMode,
  isCompact,
  imageBg = 'studio',
  blendMultiply = false,
  imageFit = 'contain',
  layoutMode = 'grid'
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
    const prodName = title || productData?.product_name || 'Desk Product';
    const rate = productData?.selling_rate ? `₹${Number(productData.selling_rate).toLocaleString('en-IN')}` : '';
    const text = `Namaste ji 🙏\nAaditya Industries ki taraf se product details:\n\n` +
      `📦 *${prodName}*\n` +
      (rate ? `💰 Price: *${rate}*\n` : '') +
      (materials ? `• Materials: ${materials}\n` : '') +
      (dimensions ? `• Dimensions: ${dimensions}\n` : '') +
      `Kripya reply karke query or order confirm karein. Dhanyawad!\n*Aaditya Industries*`;

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCardClick = (e) => {
    if (isSelectionMode && onToggleSelect) {
      onToggleSelect();
    } else if (onClick) {
      onClick(e);
    }
  };

  const sellingPrice = productData?.selling_rate ? Number(productData.selling_rate) : null;
  const currentBgConfig = CATALOG_BG_MAP[imageBg] || CATALOG_BG_MAP.studio;
  const currentImageSrc = images && images.length > 0 ? images[currentImageIndex] : 'https://placehold.co/400x300?text=No+Image';

  const isList = layoutMode === 'list';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, delay: Math.min(0.25, index * 0.04) }}
      className={`${styles.card} ${isCompact ? styles.compactCard : ''} ${isList ? styles.listCard : ''}`}
      onClick={handleCardClick}
      style={{ 
        cursor: 'pointer',
        border: isSelected ? '2px solid #6366f1' : '1px solid #e2e8f0',
        boxShadow: isSelected ? '0 0 16px rgba(99, 102, 241, 0.25)' : undefined
      }}
    >
      <div 
        className={styles.imageContainer} 
        style={{ 
          background: currentBgConfig.bg,
          position: 'relative'
        }}
      >
        {/* Ambient Glow behind image for realistic depth */}
        {currentImageSrc && !currentImageSrc.includes('placehold') && (
          <div 
            style={{
              position: 'absolute',
              inset: '12%',
              backgroundImage: `url(${currentImageSrc})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'blur(20px)',
              opacity: imageBg === 'slate' ? 0.3 : 0.12,
              transform: 'scale(1.15)',
              pointerEvents: 'none',
              zIndex: 1
            }} 
          />
        )}

        {/* Studio Pedestal / Ground Floor Shadow under product */}
        {currentBgConfig.shadow && (
          <div className={styles.shadowPedestal} />
        )}

        {/* Checkbox for Multi-Select */}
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
        
        {/* Selling Price Badge on Image Top-Right */}
        {sellingPrice !== null && (
          <div style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            background: 'linear-gradient(135deg, #0f6e56 0%, #094a39 100%)',
            backdropFilter: 'blur(6px)',
            color: 'white',
            padding: '4px 11px',
            borderRadius: '20px',
            fontSize: '0.825rem',
            fontWeight: '800',
            zIndex: 10,
            boxShadow: '0 3px 8px rgba(15,110,86,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '2px'
          }}>
            ₹{sellingPrice.toLocaleString('en-IN')}
          </div>
        )}

        {/* Category Badge */}
        {category && !onToggleSelect && (
          <div style={{ 
            position: 'absolute', 
            top: '10px', 
            left: '10px', 
            background: 'rgba(255,255,255,0.92)', 
            backdropFilter: 'blur(6px)', 
            color: '#0f172a', 
            padding: '3px 8px', 
            borderRadius: '6px', 
            fontSize: '0.725rem', 
            fontWeight: '700', 
            zIndex: 10, 
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            border: '1px solid rgba(226, 232, 240, 0.8)'
          }}>
            {category}
          </div>
        )}

        {/* Stock Badge */}
        {stock_count !== undefined && stock_count !== null && (
          <div style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            background: stock_count > 10 ? '#10b981' : stock_count > 0 ? '#d97706' : '#ef4444',
            color: 'white',
            padding: '3px 8px',
            borderRadius: '6px',
            fontSize: '0.7rem',
            fontWeight: '700',
            zIndex: 10,
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '3px'
          }}>
            {stock_count > 10 ? `In Stock (${stock_count})` : stock_count > 0 ? `Low Stock (${stock_count})` : 'Out of Stock'}
          </div>
        )}

        {/* 3D Model Toggle */}
        {model_3d_url && (
          <div style={{ position: 'absolute', top: '10px', right: sellingPrice ? '96px' : '10px', zIndex: 11 }}>
            <button
              onClick={(e) => { e.stopPropagation(); setViewMode(prev => prev === 'image' ? '3d' : 'image'); }}
              style={{
                background: 'rgba(255,255,255,0.95)',
                border: '1px solid #cbd5e1',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
              }}
              title={viewMode === 'image' ? 'View 3D Model' : 'View Image'}
            >
              {viewMode === 'image' ? <Box size={16} color="#0f6e56" /> : <Image size={16} color="#0f6e56" />}
            </button>
          </div>
        )}

        {/* Main Product Image or 3D Viewer */}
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
              src={currentImageSrc}
              alt={`${title} view ${currentImageIndex + 1}`}
              loading="lazy"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className={styles.productImage}
              style={{
                objectFit: imageFit,
                mixBlendMode: blendMultiply ? 'multiply' : 'normal',
                filter: imageBg === 'slate' ? 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))' : 'drop-shadow(0 4px 8px rgba(0,0,0,0.06))'
              }}
            />
          )}
        </AnimatePresence>

        {/* Carousel Controls */}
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem', gap: '0.5rem' }}>
          <h3 className={styles.title} style={{ margin: 0, flex: 1 }}>{title}</h3>
          
          <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', flexShrink: 0 }}>
            {/* Quick WhatsApp Button */}
            <button
              onClick={handleWhatsAppQuickShare}
              style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', cursor: 'pointer', color: '#10b981', padding: '5px 7px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
              title="Quick WhatsApp Share"
            >
              <MessageSquare size={14} />
            </button>

            {/* Standard Share */}
            <button
              onClick={handleShare}
              disabled={isSharing}
              style={{ background: '#f8fafc', border: '1px solid #cbd5e1', cursor: 'pointer', color: '#475569', padding: '5px 7px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
              title="Share Card"
            >
              <Share2 size={14} />
            </button>

            {/* Edit Button */}
            {onEdit && (
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                style={{ background: '#f8fafc', border: '1px solid #cbd5e1', cursor: 'pointer', color: '#475569', padding: '5px 7px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
                title="Edit Product"
              >
                <Edit2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Short Specs Pills */}
        {(materials || dimensions) && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', margin: '0.2rem 0 0.5rem 0' }}>
            {materials && (
              <span style={{ fontSize: '0.7rem', color: '#475569', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                🪵 {materials.length > 22 ? materials.slice(0, 22) + '...' : materials}
              </span>
            )}
            {dimensions && (
              <span style={{ fontSize: '0.7rem', color: '#475569', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                📐 {dimensions}
              </span>
            )}
          </div>
        )}

        {!showSpecs ? (
          <>
            <p className={styles.description}>{description}</p>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
              {(materials || dimensions || weight_capacity || colors) && (
                <button 
                  onClick={(e) => { e.stopPropagation(); setShowSpecs(true); }} 
                  style={{ background: '#f8fafc', border: '1px solid #cbd5e1', color: '#475569', padding: '0.4rem 0.75rem', borderRadius: '6px', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                >
                  Full Specs ▾
                </button>
              )}
            </div>
          </>
        ) : (
          <div style={{ fontSize: '0.8rem', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: 'auto' }}>
            <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '0.825rem', fontWeight: 700, color: '#1e293b' }}>Product Specifications</h4>
            <ul style={{ margin: 0, paddingLeft: '1rem', color: '#475569', lineHeight: 1.45 }}>
              {materials && <li><strong>Materials:</strong> {materials}</li>}
              {dimensions && <li><strong>Dimensions:</strong> {dimensions}</li>}
              {weight_capacity && <li><strong>Capacity:</strong> {weight_capacity}</li>}
              {colors && <li><strong>Colors:</strong> {colors}</li>}
            </ul>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowSpecs(false); }} 
                style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', padding: '0.35rem 0.75rem', borderRadius: '6px', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer', flex: 1 }}
              >
                Hide Specs ▴
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;
