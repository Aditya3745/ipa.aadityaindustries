import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../supabase';
import { Plus, Printer, CheckSquare, Square, X, MessageCircle, Search, Filter, AlertTriangle, PackageCheck, Layers, DollarSign, Image as ImageIcon, LayoutGrid, Grid3X3, List, Sparkles } from 'lucide-react';
import ProductCard, { CATALOG_BG_MAP } from '../../ProductCard';
import ProductDetailModal from '../../ProductDetailModal';
import { compressImageToWebP, convertWebPToJpeg } from '../../../utils/imageUtils';

import { getWatermarkLogo, saveOrSharePDF } from '../../../utils/pdfGenerator';
import { shareMultipleProducts } from '../../../utils/shareUtils';
import { inputStyle } from '../../../styles/formStyles';
import toast from 'react-hot-toast';

const cardStyle = { backgroundColor: 'white', padding: '1.25rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' };

export const ProductModule = ({ products = [], stock = [], suppliers = [], setModalConfig }) => {
  const [previewProduct, setPreviewProduct] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showPrintMenu, setShowPrintMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'in_stock' | 'low_stock' | 'out_of_stock'

  // Image Backdrop & View Settings (Synced with localStorage)
  const [imageBg, setImageBg] = useState(() => localStorage.getItem('catalog_image_bg') || 'studio');
  const [blendMultiply, setBlendMultiply] = useState(() => localStorage.getItem('catalog_blend_multiply') === 'true');
  const [layoutMode, setLayoutMode] = useState(() => localStorage.getItem('catalog_layout_mode') || 'grid'); // 'grid' | 'compact' | 'list'
  const [showBackdropMenu, setShowBackdropMenu] = useState(false);

  // Multi-select state
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Extract unique categories from products
  const categories = useMemo(() => {
    const set = new Set(products.map(p => p.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [products]);

  // Build map of product stock from warehouse stock records
  const stockMap = useMemo(() => {
    const map = {};
    (stock || []).forEach(s => {
      if (s.product_id) {
        map[s.product_id] = (map[s.product_id] || 0) + Number(s.quantity || 0);
      }
    });
    return map;
  }, [stock]);

  // Financial & Stock Metrics
  const metrics = useMemo(() => {
    let totalStockValuation = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach(p => {
      const pId = p.product_id || p.id;
      const stockQty = stockMap[pId] !== undefined ? stockMap[pId] : Number(p.stock_count || 0);
      const rate = Number(p.selling_rate || p.purchase_rate || p.unit_cost || p.unit_price || p.price || 0);
      const reorder = Number(p.reorder_level) || 0;

      totalStockValuation += Math.max(0, stockQty) * rate;
      if (stockQty === 0) outOfStockCount++;
      else if (reorder > 0 && stockQty <= reorder) lowStockCount++;
    });

    return { totalStockValuation, lowStockCount, outOfStockCount, totalProducts: products.length };
  }, [products, stockMap]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const nameMatch = (p.product_name || p.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (p.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (p.hsn_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (p.description || '').toLowerCase().includes(searchTerm.toLowerCase());

      const categoryMatch = selectedCategory === 'all' || p.category === selectedCategory;

      let stockMatch = true;
      const pId = p.product_id || p.id;
      const stockQty = stockMap[pId] !== undefined ? stockMap[pId] : Number(p.stock_count || 0);
      const reorder = Number(p.reorder_level) || 0;

      if (stockFilter === 'in_stock') stockMatch = stockQty > 0;
      else if (stockFilter === 'low_stock') stockMatch = stockQty > 0 && reorder > 0 && stockQty <= reorder;
      else if (stockFilter === 'out_of_stock') stockMatch = stockQty === 0;

      return nameMatch && categoryMatch && stockMatch;
    });
  }, [products, stockMap, searchTerm, selectedCategory, stockFilter]);

  const toggleProductSelection = (id) => {
    setSelectedProductIds(prev => {
      if (prev.includes(id)) {
        const updated = prev.filter(item => item !== id);
        if (updated.length === 0) setIsSelectionMode(false);
        return updated;
      } else {
        setIsSelectionMode(true);
        return [...prev, id];
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedProductIds.length === filteredProducts.length) {
      setSelectedProductIds([]);
      setIsSelectionMode(false);
    } else {
      setSelectedProductIds(filteredProducts.map(p => p.product_id || p.id));
      setIsSelectionMode(true);
    }
  };

  const handleBatchShare = async (showPrice = true) => {
    setShowShareMenu(false);
    const selectedProds = products.filter(p => selectedProductIds.includes(p.product_id || p.id));
    if (selectedProds.length === 0) {
      toast.error("Please select at least one product to share.");
      return;
    }
    const toastId = toast.loading(`Preparing ${selectedProds.length} product images for sharing...`);
    try {
      await shareMultipleProducts(selectedProds, showPrice);
      toast.success(`Shared ${selectedProds.length} products!`, { id: toastId });
    } catch (err) {
      console.error("Batch share failed", err);
      toast.error("Failed to share products", { id: toastId });
    }
  };

  const handlePrintCatalog = async (showPrice = true) => {
    setShowPrintMenu(false);
    setIsGeneratingPdf(true);
    try {
      toast.loading("Preparing catalog images...", { id: "catalog-toast" });
      const targetProducts = selectedProductIds.length > 0 
        ? products.filter(p => selectedProductIds.includes(p.product_id || p.id))
        : filteredProducts;

      const preparedProducts = await Promise.all(
        targetProducts.map(async (p) => {
          const rawImg = (p.images && p.images.length > 0) ? p.images[0] : (p.image_url || '');
          const convertedImg = await convertWebPToJpeg(rawImg);
          return {
            ...p,
            catalogImage: convertedImg
          };
        })
      );

      toast.loading("Generating PDF catalog...", { id: "catalog-toast" });
      const logoBase64 = await getWatermarkLogo();
      const { pdf } = await import('@react-pdf/renderer');
      const { CatalogDocument } = await import('./PdfCatalog');
      const blob = await pdf(<CatalogDocument products={preparedProducts} logoBase64={logoBase64} showPrice={showPrice} />).toBlob();
      const filename = showPrice ? `Product_Catalog_WithPrice_${Date.now()}.pdf` : `Product_Catalog_NoPrice_${Date.now()}.pdf`;
      await saveOrSharePDF(blob, filename, true);
      toast.success("Catalog generated successfully!", { id: "catalog-toast" });
    } catch (e) {
      console.error("Failed to generate PDF", e);
      toast.error("Failed to generate PDF", { id: "catalog-toast" });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Header & Quick Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }} className="hide-on-print">
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={22} color="#0f6e56" /> Product Catalog & Inventory
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            Browse items, track stock valuation, share catalogs on WhatsApp, and export PDF quotes.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Multi-Select Toggle Button */}
          <button
            onClick={() => {
              if (isSelectionMode) {
                setSelectedProductIds([]);
                setIsSelectionMode(false);
              } else {
                setIsSelectionMode(true);
              }
            }}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.4rem', 
              padding: '0.5rem 0.85rem', 
              background: isSelectionMode ? '#e0e7ff' : '#f8fafc', 
              color: isSelectionMode ? '#4338ca' : '#475569', 
              border: `1px solid ${isSelectionMode ? '#a5b4fc' : '#cbd5e1'}`, 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: '700',
              fontSize: '0.825rem' 
            }}
          >
            {isSelectionMode ? <CheckSquare size={16} color="#4338ca" /> : <Square size={16} />} 
            {isSelectionMode ? 'Cancel Selection' : 'Select Items'}
          </button>

          {/* Share Selected on WhatsApp Dropdown */}
          {selectedProductIds.length > 0 && (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowShareMenu(prev => !prev)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.4rem', 
                  padding: '0.5rem 0.9rem', 
                  background: '#25D366', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', 
                  cursor: 'pointer', 
                  fontWeight: '700',
                  boxShadow: '0 2px 8px rgba(37,211,102,0.3)',
                  fontSize: '0.825rem' 
                }}
              >
                <MessageCircle size={16} /> Share ({selectedProductIds.length}) ▾
              </button>
              {showShareMenu && (
                <div style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 100, minWidth: '200px', overflow: 'hidden' }}>
                  <button
                    onClick={() => handleBatchShare(true)}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.825rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid #f1f5f9' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    💰 Share With Price
                  </button>
                  <button
                    onClick={() => handleBatchShare(false)}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.825rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    🙈 Share Without Price
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Print Catalog Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowPrintMenu(prev => !prev)}
              disabled={isGeneratingPdf}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: isGeneratingPdf ? 'not-allowed' : 'pointer', fontWeight: '700', fontSize: '0.825rem' }}
            >
              <Printer size={16} /> {isGeneratingPdf ? 'Generating...' : (selectedProductIds.length > 0 ? `Print PDF (${selectedProductIds.length}) ▾` : 'Print Catalog ▾')}
            </button>
            {showPrintMenu && (
              <div style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 100, minWidth: '190px', overflow: 'hidden' }}>
                <button
                  onClick={() => handlePrintCatalog(true)}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.825rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid #f1f5f9' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  💰 With Price
                </button>
                <button
                  onClick={() => handlePrintCatalog(false)}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.825rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  🙈 Without Price
                </button>
              </div>
            )}
          </div>

          {/* Add Product Button */}
          <button 
            onClick={() => setModalConfig({ isOpen: true, type: 'product' })} 
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#0f6e56', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 6px rgba(15,110,86,0.2)' }}
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* Catalog Quick Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Products</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f172a' }}>{metrics.totalProducts}</strong>
          <span style={{ fontSize: '0.725rem', color: '#64748b' }}>In Catalog</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Stock Valuation</span>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: '#0f6e56' }}>
            ₹{Math.round(metrics.totalStockValuation).toLocaleString('en-IN')}
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#10b981', fontWeight: 600 }}>Selling value</span>
        </div>

        <div 
          onClick={() => setStockFilter(stockFilter === 'low_stock' ? 'all' : 'low_stock')}
          style={{ backgroundColor: metrics.lowStockCount > 0 ? '#fffbeb' : 'white', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${metrics.lowStockCount > 0 ? '#fde68a' : '#e2e8f0'}`, cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: metrics.lowStockCount > 0 ? '#b45309' : '#64748b', fontWeight: 600 }}>Low Stock Alert</span>
            {metrics.lowStockCount > 0 && <AlertTriangle size={15} color="#d97706" />}
          </div>
          <strong style={{ display: 'block', fontSize: '1.25rem', color: metrics.lowStockCount > 0 ? '#b45309' : '#0f172a' }}>
            {metrics.lowStockCount} Items
          </strong>
          <span style={{ fontSize: '0.725rem', color: '#d97706', fontWeight: 600 }}>
            {stockFilter === 'low_stock' ? '✓ Filter Active' : 'Click to filter low stock'}
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div style={{ ...cardStyle, padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search product by name, HSN, materials, or category..." 
              style={{ ...inputStyle, paddingLeft: '2.25rem' }} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {/* Category Select */}
            <select
              style={{ padding: '0.55rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.825rem', backgroundColor: 'white', color: '#0f172a' }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.filter(c => c !== 'all').map((cat, idx) => (
                <option key={idx} value={cat}>{cat}</option>
              ))}
            </select>

            {/* Stock Filter Select */}
            <select
              style={{ padding: '0.55rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.825rem', backgroundColor: 'white', color: '#0f172a' }}
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
            >
              <option value="all">All Stock Status</option>
              <option value="in_stock">In Stock (&gt;0)</option>
              <option value="low_stock">⚠️ Low Stock (≤ Reorder)</option>
              <option value="out_of_stock">Out of Stock (0)</option>
            </select>

            {/* Backdrop Customization Button */}
            <button
              type="button"
              onClick={() => setShowBackdropMenu(prev => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: `1px solid ${showBackdropMenu ? '#0f6e56' : '#cbd5e1'}`,
                backgroundColor: showBackdropMenu ? '#e1f5ee' : '#ffffff',
                color: showBackdropMenu ? '#04342c' : '#334155',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Customize Image Backdrop / Studio Lighting"
            >
              <ImageIcon size={14} color="#0f6e56" />
              <span>Backdrop: {CATALOG_BG_MAP[imageBg]?.name || 'Studio'}</span>
            </button>

            {/* Layout Mode Switcher */}
            <div style={{ display: 'flex', gap: '2px', backgroundColor: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <button
                type="button"
                onClick={() => { setLayoutMode('grid'); localStorage.setItem('catalog_layout_mode', 'grid'); }}
                title="Grid View"
                style={{
                  padding: '4px 7px',
                  border: 'none',
                  borderRadius: '5px',
                  backgroundColor: layoutMode === 'grid' ? 'white' : 'transparent',
                  color: layoutMode === 'grid' ? '#0f6e56' : '#64748b',
                  boxShadow: layoutMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  cursor: 'pointer'
                }}
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                onClick={() => { setLayoutMode('compact'); localStorage.setItem('catalog_layout_mode', 'compact'); }}
                title="Compact Grid"
                style={{
                  padding: '4px 7px',
                  border: 'none',
                  borderRadius: '5px',
                  backgroundColor: layoutMode === 'compact' ? 'white' : 'transparent',
                  color: layoutMode === 'compact' ? '#0f6e56' : '#64748b',
                  boxShadow: layoutMode === 'compact' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  cursor: 'pointer'
                }}
              >
                <Grid3X3 size={15} />
              </button>
              <button
                type="button"
                onClick={() => { setLayoutMode('list'); localStorage.setItem('catalog_layout_mode', 'list'); }}
                title="List View"
                style={{
                  padding: '4px 7px',
                  border: 'none',
                  borderRadius: '5px',
                  backgroundColor: layoutMode === 'list' ? 'white' : 'transparent',
                  color: layoutMode === 'list' ? '#0f6e56' : '#64748b',
                  boxShadow: layoutMode === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  cursor: 'pointer'
                }}
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Backdrop Preset Options */}
        {showBackdropMenu && (
          <div style={{
            marginTop: '0.75rem',
            paddingTop: '0.75rem',
            borderTop: '1px dashed #cbd5e1',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.4rem',
            alignItems: 'center'
          }}>
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: '#0f172a', marginRight: '4px' }}>
              🎨 Image Background:
            </span>
            {Object.entries(CATALOG_BG_MAP).map(([key, cfg]) => {
              const isActive = imageBg === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => { setImageBg(key); localStorage.setItem('catalog_image_bg', key); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.3rem 0.6rem',
                    borderRadius: '6px',
                    border: `1px solid ${isActive ? '#0f6e56' : '#cbd5e1'}`,
                    backgroundColor: isActive ? '#e1f5ee' : '#f8fafc',
                    color: isActive ? '#04342c' : '#334155',
                    fontSize: '0.75rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  <span>{cfg.icon}</span>
                  <span>{cfg.name}</span>
                </button>
              );
            })}

            {/* Blend Multiply Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !blendMultiply;
                setBlendMultiply(next);
                localStorage.setItem('catalog_blend_multiply', String(next));
              }}
              style={{
                marginLeft: '4px',
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: `1px solid ${blendMultiply ? '#86efac' : '#cbd5e1'}`,
                backgroundColor: blendMultiply ? '#f0fdf4' : '#f8fafc',
                color: blendMultiply ? '#166534' : '#475569',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              🪄 {blendMultiply ? 'Blend White BG: ON' : 'Blend White BG'}
            </button>
          </div>
        )}
      </div>

      {/* Sticky Floating Action Bar when Items are Selected */}
      {selectedProductIds.length > 0 && (
        <div style={{
          position: 'sticky',
          top: '12px',
          zIndex: 90,
          background: 'rgba(15, 23, 42, 0.92)',
          backdropFilter: 'blur(12px)',
          color: 'white',
          padding: '0.75rem 1.25rem',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              onClick={toggleSelectAll}
              style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}
            >
              {selectedProductIds.length === filteredProducts.length ? 'Deselect All' : 'Select All Filtered'}
            </button>
            <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>
              ✓ <strong style={{ color: '#818cf8' }}>{selectedProductIds.length}</strong> items selected
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={() => handleBatchShare(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', background: '#25D366', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}
            >
              <MessageCircle size={14} /> WhatsApp (With Price)
            </button>
            <button
              onClick={() => handleBatchShare(false)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', background: '#0284c7', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}
            >
              <MessageCircle size={14} /> WhatsApp (No Price)
            </button>
            <button
              onClick={() => { setSelectedProductIds([]); setIsSelectionMode(false); }}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
              title="Clear selection"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
      
      <div className="catalog-cover hide-on-print">
        <img src="/logo.png" alt="Aaditya Industries Logo" style={{ maxWidth: '350px', width: '70%', height: 'auto' }} />
      </div>

      {/* Product Cards Presentation */}
      <div 
        className="product-module-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: layoutMode === 'compact' 
            ? 'repeat(auto-fill, minmax(210px, 1fr))' 
            : layoutMode === 'list' 
              ? '1fr' 
              : 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: layoutMode === 'compact' ? '0.85rem' : '1.25rem'
        }}
      >
        {filteredProducts.map((product, index) => {
          const prodId = product.product_id || product.id;
          const isSelected = selectedProductIds.includes(prodId);
          return (
            <ProductCard
              key={prodId}
              index={index}
              isCompact={layoutMode === 'compact'}
              layoutMode={layoutMode}
              imageBg={imageBg}
              blendMultiply={blendMultiply}
              onEdit={() => setModalConfig({ isOpen: true, type: 'product', editData: product })}
              title={product.title || product.product_name}
              description={product.description}
              images={product.images || (product.image_url ? [product.image_url] : [])}
              category={product.category}
              badge={product.badge}
              materials={product.materials}
              dimensions={product.dimensions}
              weight_capacity={product.weight_capacity}
              colors={product.colors}
              stock_count={stockMap[prodId] !== undefined ? stockMap[prodId] : (product.stock_count ?? 0)}
              model_3d_url={product.model_3d_url}
              onClick={() => setPreviewProduct(product)}
              productData={product}
              isSelected={isSelected}
              onToggleSelect={() => toggleProductSelection(prodId)}
              isSelectionMode={isSelectionMode}
            />
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '12px', backgroundColor: 'white' }}>
          No products found matching your search and filter criteria.
        </div>
      )}

      {previewProduct && (
        <ProductDetailModal 
          product={previewProduct} 
          suppliers={suppliers}
          imageBg={imageBg}
          onClose={() => setPreviewProduct(null)} 
        />
      )}
    </div>
  );
};

export const ProductModal = ({ onClose, editData, onSuccess, suppliers = [] }) => {
  const [formData, setFormData] = useState(editData || { 
    product_name: '', 
    category: 'Furniture', 
    product_type: 'Chair',
    unit: 'Piece',
    stock_count: 0,
    purchase_rate: 0,
    selling_rate: 0, 
    cgst: 0,
    sgst: 0,
    igst: 0,
    reorder_level: 0,
    hsn_code: '9401',
    supplier_id: editData?.supplier_id || '',
    description: '',
    image_url: '',
    model_3d_url: '',
    materials: '',
    dimensions: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productIdPreview, setProductIdPreview] = useState('AIND/PID/...');

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
         toast.error('Please select an image smaller than 5MB');
         return;
      }
      try {
        const webpBase64 = await compressImageToWebP(file, 800, 0.8);
        setFormData({ ...formData, image_url: webpBase64 });
      } catch (err) {
        console.error("Failed to compress image", err);
        toast.error("Failed to process image.");
      }
    }
  };

  useEffect(() => {
    if (editData) {
      setProductIdPreview(editData.product_id);
      const fetchExistingStock = async () => {
        const { data: stockData } = await supabase.from('stock').select('quantity').eq('product_id', editData.product_id).maybeSingle();
        if (stockData) {
          setFormData(prev => ({ ...prev, stock_count: stockData.quantity }));
        }
      };
      fetchExistingStock();
    } else {
      const fetchSeq = async () => {
        const { data: productsData } = await supabase.from('products').select('product_id').order('product_id', { ascending: false }).limit(1);
        let nextVal = 1;
        if (productsData && productsData.length > 0 && productsData[0].product_id) {
          const match = productsData[0].product_id.match(/(\d+)$/);
          if (match) {
            nextVal = parseInt(match[1], 10) + 1;
          }
        }
        setProductIdPreview(`AIND/PID/${String(nextVal).padStart(3, '0')}`);
      };
      fetchSeq();
    }
  }, [editData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const productData = {
      product_name: formData.product_name,
      category: formData.category,
      product_type: formData.product_type,
      unit: formData.unit,
      purchase_rate: formData.purchase_rate,
      selling_rate: formData.selling_rate,
      cgst: formData.cgst,
      sgst: formData.sgst,
      igst: formData.igst,
      reorder_level: formData.reorder_level,
      hsn_code: formData.hsn_code,
      supplier_id: formData.supplier_id || null,
      description: formData.description,
      image_url: formData.image_url
    };

    try {
      let currentProductId = editData ? editData.product_id : null;
      if (!currentProductId) {
        const { data: productsData } = await supabase.from('products').select('product_id').order('product_id', { ascending: false }).limit(1);
        let nextVal = 1; let prefix = 'AIND/PID/';
        if (productsData && productsData.length > 0 && productsData[0].product_id) {
          const match = productsData[0].product_id.match(/(\d+)$/);
          if (match) {
            nextVal = parseInt(match[1], 10) + 1;
            prefix = productsData[0].product_id.substring(0, productsData[0].product_id.length - match[1].length);
          }
        }
        currentProductId = `${prefix}${String(nextVal).padStart(3, '0')}`;
        productData.product_id = currentProductId;
      }

      // Handle image upload to storage if it's a new base64 image
      if (formData.image_url && formData.image_url.startsWith('data:image/webp')) {
        try {
          const base64Data = formData.image_url.split(',')[1];
          const byteCharacters = atob(base64Data);
          const byteArrays = [];
          for (let offset = 0; offset < byteCharacters.length; offset += 512) {
            const slice = byteCharacters.slice(offset, offset + 512);
            const byteNumbers = new Array(slice.length);
            for (let i = 0; i < slice.length; i++) {
              byteNumbers[i] = slice.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            byteArrays.push(byteArray);
          }
          const blob = new Blob(byteArrays, { type: 'image/webp' });
          
          const safeName = (productData.product_name || currentProductId).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
          const fileName = `${Date.now()}_${safeName}.webp`;
          const filePath = `product_images/${fileName}`;
          
          const { data: uploadData, error: uploadError } = await supabase.storage.from('images').upload(filePath, blob, { contentType: 'image/webp', upsert: true });
          if (!uploadError) {
            const { data: publicUrlData } = supabase.storage.from('images').getPublicUrl(filePath);
            productData.image_url = publicUrlData.publicUrl;
          } else {
            console.error("Storage upload failed:", uploadError);
          }
        } catch (err) {
          console.error("Failed to upload image to storage", err);
        }
      }

      if (editData) {
        const { error } = await supabase.from('products').update(productData).eq('product_id', currentProductId);
        if (error) throw error;
        
        // Try updating existing stock, or create if missing
        const { data: existingStock } = await supabase.from('stock').select('stock_id').eq('product_id', currentProductId).maybeSingle();
        if (existingStock) {
          await supabase.from('stock').update({ quantity: formData.stock_count || 0, min_quantity: formData.reorder_level || 0 }).eq('product_id', currentProductId);
        } else {
          await supabase.from('stock').insert([{ product_id: currentProductId, quantity: formData.stock_count || 0, location: 'Main Warehouse', min_quantity: formData.reorder_level || 0 }]);
        }

        toast.success("Product updated successfully!");
      } else {
        let nextVal = parseInt(currentProductId.match(/(\d+)$/)[1], 10);
        
        const { error } = await supabase.from('products').insert([productData]);
        if (error) throw error;
        
        // Initialize stock for new product
        const stockData = {
          product_id: productData.product_id,
          quantity: formData.stock_count || 0,
          location: 'Main Warehouse',
          min_quantity: formData.reorder_level || 0
        };
        const { error: stockError } = await supabase.from('stock').insert([stockData]);
        if (stockError) console.error("Failed to initialize stock:", stockError);

        await supabase.from('sequence_manager').update({ current_val: nextVal }).eq('seq_name', 'PROD_ID');
        toast.success("Product added successfully!");
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) { 
      console.error(err); 
      toast.error(`Failed to ${editData ? 'update' : 'add'} product: ` + (err.message || '')); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  const modalInputStyle = { width: '100%', padding: '0.55rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.875rem' };
  const labelStyle = { display: 'block', marginBottom: '0.3rem', fontWeight: '600', fontSize: '0.775rem', color: '#475569' };
  const gridStyle3 = { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
      <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
        <h2 style={{ margin: '0 0 1.25rem 0', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', fontWeight: 800, color: '#0f172a' }}>
          {editData ? '✏️ Edit Product Specifications' : '✨ Add New Product'}
        </h2>
        <form onSubmit={handleSubmit}>
          
          {/* Row 1 */}
          <div style={gridStyle3}>
            <div>
              <label style={labelStyle}>Product ID (Auto):</label>
              <input type="text" style={{ ...modalInputStyle, backgroundColor: '#f1f5f9', color: '#64748b', fontWeight: 700 }} value={productIdPreview} disabled />
            </div>
            <div>
              <label style={labelStyle}>Product Name *</label>
              <input type="text" style={modalInputStyle} required value={formData.product_name || ''} onChange={e => setFormData({...formData, product_name: e.target.value})} placeholder="e.g. Dual Desk Bench" />
            </div>
            <div>
              <label style={labelStyle}>Category *</label>
              <select style={modalInputStyle} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                <option value="Furniture">Furniture</option>
                <option value="Desk Set">Desk Set</option>
                <option value="Electronics">Electronics</option>
                <option value="Raw Material">Raw Material</option>
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div style={gridStyle3}>
            <div>
              <label style={labelStyle}>Product Type</label>
              <select style={modalInputStyle} value={formData.product_type} onChange={e => setFormData({...formData, product_type: e.target.value})}>
                <option value="Chair">Chair</option>
                <option value="Table">Table</option>
                <option value="Bench">Bench</option>
                <option value="Sofa">Sofa</option>
                <option value="Bed">Bed</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Unit</label>
              <select style={modalInputStyle} value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})}>
                <option value="Piece">Piece</option>
                <option value="Box">Box</option>
                <option value="Set">Set</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Initial Stock Qty</label>
              <input type="number" style={modalInputStyle} value={formData.stock_count || 0} onChange={e => setFormData({...formData, stock_count: Number(e.target.value)})} />
            </div>
          </div>

          {/* Row 3 */}
          <div style={gridStyle3}>
            <div>
              <label style={labelStyle}>Purchase Rate (₹)</label>
              <input type="number" step="0.01" style={modalInputStyle} value={formData.purchase_rate || 0} onChange={e => setFormData({...formData, purchase_rate: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>Selling Rate (₹) *</label>
              <input type="number" step="0.01" style={{ ...modalInputStyle, fontWeight: 700, color: '#0f6e56' }} required value={formData.selling_rate || 0} onChange={e => setFormData({...formData, selling_rate: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>HSN Code</label>
              <input type="text" style={modalInputStyle} value={formData.hsn_code} onChange={e => setFormData({...formData, hsn_code: e.target.value})} />
            </div>
          </div>

          {/* Row 4: Taxes, Reorder & Supplier */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>CGST (%)</label>
              <input type="number" step="0.01" style={modalInputStyle} value={formData.cgst} onChange={e => setFormData({...formData, cgst: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>SGST (%)</label>
              <input type="number" step="0.01" style={modalInputStyle} value={formData.sgst} onChange={e => setFormData({...formData, sgst: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>IGST (%)</label>
              <input type="number" step="0.01" style={modalInputStyle} value={formData.igst} onChange={e => setFormData({...formData, igst: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>Reorder Level</label>
              <input type="number" style={modalInputStyle} value={formData.reorder_level} onChange={e => setFormData({...formData, reorder_level: Number(e.target.value)})} />
            </div>
            <div>
              <label style={labelStyle}>Assigned Supplier</label>
              <select style={modalInputStyle} value={formData.supplier_id || ''} onChange={e => setFormData({...formData, supplier_id: e.target.value})}>
                <option value="">-- None --</option>
                {suppliers.map(s => (
                  <option key={s.supplier_id} value={s.supplier_id}>
                    {s.supp_comp_name} ({s.supp_comp_no || s.supp_comp_person_no || 'No Phone'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '1rem 0' }} />
          <h3 style={{ fontSize: '0.95rem', marginBottom: '0.75rem', color: '#1e293b', fontWeight: 700 }}>🌐 Web Catalog Specifications & Images</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              <div>
                <label style={labelStyle}>Materials Specification</label>
                <input type="text" style={modalInputStyle} placeholder="e.g. Baggas Board / Mild Steel Frame" value={formData.materials || ''} onChange={e => setFormData({...formData, materials: e.target.value})} />
              </div>
              <div>
                <label style={labelStyle}>Dimensions</label>
                <input type="text" style={modalInputStyle} placeholder="e.g. 4ft × 2ft × 2.5ft" value={formData.dimensions || ''} onChange={e => setFormData({...formData, dimensions: e.target.value})} />
              </div>
              <div>
                <label style={labelStyle}>Product Image Upload</label>
                <input type="file" accept="image/*" style={modalInputStyle} onChange={handleImageUpload} />
              </div>
              <div>
                <label style={labelStyle}>3D Model GLB/GLTF URL (Optional)</label>
                <input type="text" style={modalInputStyle} placeholder="https://..." value={formData.model_3d_url || ''} onChange={e => setFormData({...formData, model_3d_url: e.target.value})} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Description / Product Highlights</label>
              <textarea style={{ ...modalInputStyle, resize: 'vertical', minHeight: '150px' }} value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Enter detailed product description..." />
              {formData.image_url && <img src={formData.image_url} alt="Preview" style={{ width: '100%', maxHeight: '100px', objectFit: 'contain', marginTop: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }} />}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
            <button type="button" onClick={onClose} style={{ padding: '0.6rem 1.5rem', background: 'white', color: '#64748b', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
            <button type="submit" disabled={isSubmitting} style={{ padding: '0.6rem 2rem', background: '#0f6e56', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}>{isSubmitting ? 'Saving...' : (editData ? 'Update Product' : 'Save Product')}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
