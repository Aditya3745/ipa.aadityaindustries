import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../supabase';
import ProductCard, { CATALOG_BG_MAP } from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import { 
  Search, 
  Filter, 
  SlidersHorizontal, 
  LayoutGrid, 
  Grid3X3, 
  List, 
  Sparkles, 
  MessageSquare, 
  X, 
  Layers, 
  Check, 
  ArrowUpDown,
  Image as ImageIcon
} from 'lucide-react';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // Search, Filter & Sort State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('featured'); // 'featured' | 'price_asc' | 'price_desc' | 'name' | 'stock'
  const [onlyInStock, setOnlyInStock] = useState(false);
  
  // Layout & Visual Backdrop Settings (Persisted in localStorage)
  const [imageBg, setImageBg] = useState(() => localStorage.getItem('catalog_image_bg') || 'studio');
  const [blendMultiply, setBlendMultiply] = useState(() => localStorage.getItem('catalog_blend_multiply') === 'true');
  const [imageFit, setImageFit] = useState(() => localStorage.getItem('catalog_image_fit') || 'contain');
  const [layoutMode, setLayoutMode] = useState(() => localStorage.getItem('catalog_layout_mode') || 'grid'); // 'grid' | 'compact' | 'list'
  const [showBackdropControls, setShowBackdropControls] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('is_visible', true)
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: false });
          
        if (error) throw error;
        setProducts(data || []);
      } catch (error) {
        console.error("Error fetching products: ", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Save backdrop preferences
  const updateImageBg = (bgKey) => {
    setImageBg(bgKey);
    localStorage.setItem('catalog_image_bg', bgKey);
  };

  const toggleBlendMultiply = () => {
    const nextVal = !blendMultiply;
    setBlendMultiply(nextVal);
    localStorage.setItem('catalog_blend_multiply', String(nextVal));
  };

  const updateImageFit = (fitVal) => {
    setImageFit(fitVal);
    localStorage.setItem('catalog_image_fit', fitVal);
  };

  const updateLayoutMode = (mode) => {
    setLayoutMode(mode);
    localStorage.setItem('catalog_layout_mode', mode);
  };

  // Derive dynamic categories with counts
  const { categories, categoryCounts } = useMemo(() => {
    const counts = { All: products.length };
    products.forEach(p => {
      if (p.category) {
        counts[p.category] = (counts[p.category] || 0) + 1;
      }
    });
    const unique = ['All', ...Object.keys(counts).filter(k => k !== 'All')];
    return { categories: unique, categoryCounts: counts };
  }, [products]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let result = products.filter(p => {
      const title = (p.title || p.product_name || '').toLowerCase();
      const desc = (p.description || '').toLowerCase();
      const cat = (p.category || '').toLowerCase();
      const mat = (p.materials || '').toLowerCase();
      const q = searchTerm.toLowerCase().trim();

      const matchesSearch = !q || title.includes(q) || desc.includes(q) || cat.includes(q) || mat.includes(q);
      const matchesCat = activeCategory === 'All' || p.category === activeCategory;
      const matchesStock = !onlyInStock || (p.stock_count > 0);

      return matchesSearch && matchesCat && matchesStock;
    });

    // Sorting
    result.sort((a, b) => {
      const priceA = Number(a.selling_rate || a.price || 0);
      const priceB = Number(b.selling_rate || b.price || 0);
      const nameA = (a.title || a.product_name || '').toLowerCase();
      const nameB = (b.title || b.product_name || '').toLowerCase();

      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'name') return nameA.localeCompare(nameB);
      if (sortBy === 'stock') return (b.stock_count || 0) - (a.stock_count || 0);
      return (a.display_order ?? 999) - (b.display_order ?? 999);
    });

    return result;
  }, [products, activeCategory, searchTerm, onlyInStock, sortBy]);

  const hasActiveFilters = searchTerm !== '' || activeCategory !== 'All' || onlyInStock || sortBy !== 'featured';

  const resetFilters = () => {
    setSearchTerm('');
    setActiveCategory('All');
    setOnlyInStock(false);
    setSortBy('featured');
  };

  const handleGeneralWhatsAppInquiry = () => {
    const text = `Namaste Aaditya Industries 🙏\nMain aapke complete product catalog se enquiry karna chahta hoon.\nKripya catalogue & latest rates share karein.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <main style={{ padding: '1.5rem 0 3.5rem 0', backgroundColor: '#f8fafc', minHeight: '85vh' }}>
      <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 1rem' }}>
        
        {/* Sleek Modern Catalog Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f6e56 50%, #04342c 100%)',
          borderRadius: '16px',
          padding: '2rem 1.5rem',
          color: 'white',
          boxShadow: '0 10px 25px -5px rgba(15, 110, 86, 0.3)',
          marginBottom: '1.75rem',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Subtle decorative glow circle */}
          <div style={{
            position: 'absolute',
            top: '-40px',
            right: '-40px',
            width: '220px',
            height: '220px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 70%)',
            pointerEvents: 'none'
          }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem', position: 'relative', zIndex: 2 }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.65rem', letterSpacing: '0.5px' }}>
                <Sparkles size={13} color="#86efac" /> OFFICIAL PRODUCT CATALOGUE
              </div>
              <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.25rem)', margin: 0, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.5px' }}>
                Premium Office & Library Furniture
              </h1>
              <p style={{ color: '#d1fae5', margin: '0.5rem 0 0 0', fontSize: 'clamp(0.85rem, 2vw, 0.95rem)', maxWidth: '640px', lineHeight: 1.5 }}>
                Ergonomic chairs, modular library desk benches, workstations, and executive seating — built for performance & long-lasting durability.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                onClick={handleGeneralWhatsAppInquiry}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#25D366',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '0.65rem 1.15rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(37, 211, 102, 0.35)',
                  transition: 'transform 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <MessageSquare size={16} /> Bulk Quote on WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* Search, Sort & Control Bar */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
          marginBottom: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem'
        }}>
          {/* Top Row: Search + Sort + Layout & Backdrop Toggles */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            {/* Search Input */}
            <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
              <Search size={17} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search chair, desk, material (e.g. Mesh, Baggas)..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 2.25rem 0.65rem 2.4rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#f8fafc',
                  transition: 'all 0.2s ease',
                  color: '#0f172a'
                }}
                onFocus={e => { e.target.style.backgroundColor = 'white'; e.target.style.borderColor = '#0f6e56'; }}
                onBlur={e => { e.target.style.backgroundColor = '#f8fafc'; e.target.style.borderColor = '#cbd5e1'; }}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Right Controls Group */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              
              {/* Sort Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0.2rem 0.6rem' }}>
                <ArrowUpDown size={14} color="#64748b" />
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  style={{ border: 'none', background: 'transparent', fontSize: '0.825rem', fontWeight: 600, color: '#334155', cursor: 'pointer', padding: '0.35rem 0', outline: 'none' }}
                >
                  <option value="featured">Featured Order</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                  <option value="stock">Highest Stock</option>
                </select>
              </div>

              {/* Only In-Stock Filter Chip */}
              <button
                type="button"
                onClick={() => setOnlyInStock(!onlyInStock)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '10px',
                  border: `1px solid ${onlyInStock ? '#86efac' : '#cbd5e1'}`,
                  backgroundColor: onlyInStock ? '#f0fdf4' : '#f8fafc',
                  color: onlyInStock ? '#166534' : '#475569',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Check size={14} style={{ opacity: onlyInStock ? 1 : 0.3 }} /> In Stock Only
              </button>

              {/* Toggle Backdrop Customization Panel */}
              <button
                type="button"
                onClick={() => setShowBackdropControls(prev => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '10px',
                  border: `1px solid ${showBackdropControls ? '#0f6e56' : '#cbd5e1'}`,
                  backgroundColor: showBackdropControls ? '#e1f5ee' : '#f8fafc',
                  color: showBackdropControls ? '#04342c' : '#475569',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="Customize Image Background & Studio Lighting"
              >
                <ImageIcon size={14} color={showBackdropControls ? '#0f6e56' : '#64748b'} />
                <span>Image Backdrop</span>
                <span style={{ fontSize: '0.7rem', backgroundColor: '#0f6e56', color: 'white', padding: '1px 5px', borderRadius: '4px' }}>
                  {CATALOG_BG_MAP[imageBg]?.icon || '🌟'}
                </span>
              </button>

              {/* View Layout Switcher (Grid, Compact, List) */}
              <div style={{ display: 'flex', gap: '2px', backgroundColor: '#f1f5f9', padding: '3px', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                <button
                  type="button"
                  onClick={() => updateLayoutMode('grid')}
                  title="Standard Grid View"
                  style={{
                    padding: '5px 8px',
                    border: 'none',
                    borderRadius: '6px',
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
                  onClick={() => updateLayoutMode('compact')}
                  title="Compact Grid View"
                  style={{
                    padding: '5px 8px',
                    border: 'none',
                    borderRadius: '6px',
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
                  onClick={() => updateLayoutMode('list')}
                  title="List View"
                  style={{
                    padding: '5px 8px',
                    border: 'none',
                    borderRadius: '6px',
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

          {/* Interactive Image Backdrop Customization Bar */}
          {showBackdropControls && (
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              animation: 'fadeIn 0.2s ease-in-out'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  🎨 Catalog Image Background & Lighting Presets:
                </span>
                <span style={{ fontSize: '0.725rem', color: '#64748b' }}>
                  Click preset to change background for all catalog items
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {Object.entries(CATALOG_BG_MAP).map(([key, cfg]) => {
                  const isActive = imageBg === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateImageBg(key)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.35rem 0.65rem',
                        borderRadius: '8px',
                        border: `1.5px solid ${isActive ? '#0f6e56' : '#cbd5e1'}`,
                        backgroundColor: isActive ? '#e1f5ee' : 'white',
                        color: isActive ? '#04342c' : '#334155',
                        fontSize: '0.775rem',
                        fontWeight: isActive ? 700 : 500,
                        cursor: 'pointer',
                        boxShadow: isActive ? '0 2px 6px rgba(15,110,86,0.18)' : '0 1px 2px rgba(0,0,0,0.03)',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <span>{cfg.icon}</span>
                      <span>{cfg.name}</span>
                    </button>
                  );
                })}

                <div style={{ height: '20px', width: '1px', backgroundColor: '#cbd5e1', margin: '0 4px' }} />

                {/* Blend Multiply Toggle (Removes solid white backgrounds) */}
                <button
                  type="button"
                  onClick={toggleBlendMultiply}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${blendMultiply ? '#86efac' : '#cbd5e1'}`,
                    backgroundColor: blendMultiply ? '#f0fdf4' : 'white',
                    color: blendMultiply ? '#166534' : '#475569',
                    fontSize: '0.775rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Blends away white photo edges on backdrop"
                >
                  <span>🪄</span>
                  <span>{blendMultiply ? 'Blend White BG: ON' : 'Blend White BG'}</span>
                </button>

                {/* Image Fit Mode Toggle */}
                <button
                  type="button"
                  onClick={() => updateImageFit(imageFit === 'contain' ? 'cover' : 'contain')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: 'white',
                    color: '#334155',
                    fontSize: '0.775rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Toggle between fit inside frame and fill entire frame"
                >
                  <span>📐 Mode: {imageFit === 'contain' ? 'Fit (Contain)' : 'Fill (Cover)'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Dynamic Categories Pill Bar */}
          <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', paddingBottom: '0.2rem', scrollbarWidth: 'thin' }}>
            {categories.map(cat => {
              const count = categoryCounts[cat] || 0;
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  style={{
                    padding: '0.45rem 0.95rem',
                    borderRadius: '50px',
                    border: isActive ? 'none' : '1px solid #cbd5e1',
                    backgroundColor: isActive ? '#0f6e56' : '#ffffff',
                    color: isActive ? '#ffffff' : '#334155',
                    fontSize: '0.825rem',
                    fontWeight: isActive ? 700 : 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    whiteSpace: 'nowrap',
                    boxShadow: isActive ? '0 2px 8px rgba(15,110,86,0.25)' : 'none',
                    transition: 'all 0.18s ease'
                  }}
                >
                  <span>{cat}</span>
                  <span style={{
                    fontSize: '0.72rem',
                    padding: '1px 6px',
                    borderRadius: '10px',
                    backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                    color: isActive ? '#ffffff' : '#64748b'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Filter Indicators & Count */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b', paddingTop: '0.25rem', borderTop: '1px dashed #e2e8f0' }}>
            <span>
              Showing <strong style={{ color: '#0f172a' }}>{filteredProducts.length}</strong> of {products.length} products
              {activeCategory !== 'All' && <span> in <strong style={{ color: '#0f6e56' }}>{activeCategory}</strong></span>}
              {searchTerm && <span> matching "<strong>{searchTerm}</strong>"</span>}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.775rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}
              >
                <X size={13} /> Reset Filters
              </button>
            )}
          </div>

        </div>

        {/* Product Cards Presentation */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
            <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#0f6e56', borderRadius: '50%', margin: '0 auto 1rem auto', animation: 'spin 0.8s linear infinite' }} />
            <div style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>Loading Catalog Items...</div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '4rem 1.5rem',
            backgroundColor: 'white',
            borderRadius: '16px',
            border: '1px dashed #cbd5e1',
            margin: '1rem 0'
          }}>
            <Layers size={40} color="#94a3b8" style={{ margin: '0 auto 1rem auto' }} />
            <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: '0 0 0.5rem 0', fontWeight: 700 }}>No Products Found</h3>
            <p style={{ color: '#64748b', fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 1.25rem auto' }}>
              Aapke search ya selected filter ke mutabiq koi product match nahi hua. Kripya filter reset karke dekhein.
            </p>
            <button
              onClick={resetFilters}
              style={{ padding: '0.6rem 1.25rem', backgroundColor: '#0f6e56', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: layoutMode === 'compact' 
              ? 'repeat(auto-fill, minmax(220px, 1fr))' 
              : layoutMode === 'list' 
                ? '1fr' 
                : 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: layoutMode === 'compact' ? '1rem' : '1.5rem'
          }}>
            {filteredProducts.map((product, index) => {
              const prodId = product.product_id || product.id;
              return (
                <ProductCard
                  key={prodId}
                  index={index}
                  title={product.title || product.product_name}
                  description={product.description}
                  images={product.images || (product.image_url ? [product.image_url] : [])}
                  category={product.category}
                  badge={product.badge}
                  materials={product.materials}
                  dimensions={product.dimensions}
                  weight_capacity={product.weight_capacity}
                  colors={product.colors}
                  stock_count={product.stock_count}
                  model_3d_url={product.model_3d_url}
                  onClick={() => setSelectedProduct(product)}
                  productData={product}
                  imageBg={imageBg}
                  blendMultiply={blendMultiply}
                  imageFit={imageFit}
                  layoutMode={layoutMode}
                  isCompact={layoutMode === 'compact'}
                />
              );
            })}
          </div>
        )}

      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal 
          product={selectedProduct} 
          onClose={() => setSelectedProduct(null)} 
          imageBg={imageBg}
        />
      )}
    </main>
  );
};

export default Products;