import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    paddingTop: 45,
    paddingBottom: 45,
    paddingHorizontal: 28,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica'
  },
  coverPage: {
    padding: 35,
    backgroundColor: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    fontFamily: 'Helvetica'
  },
  coverCard: {
    width: '100%',
    border: '2px solid #0f6e56',
    borderRadius: 12,
    padding: 28,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff'
  },
  topAccentBar: {
    width: 60,
    height: 4,
    backgroundColor: '#0f6e56',
    borderRadius: 2,
    marginBottom: 16
  },
  logo: {
    width: 170,
    maxHeight: 65,
    objectFit: 'contain',
    marginBottom: 16
  },
  coverCompany: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#064e3b',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 4
  },
  coverTitle: {
    fontSize: 15,
    color: '#0f172a',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 4
  },
  coverSubtitle: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 1.35
  },
  dividerLine: {
    width: '85%',
    height: 1,
    backgroundColor: '#e2e8f0',
    marginBottom: 16
  },

  // Category Index on Cover Page
  categoryIndexBox: {
    width: '92%',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16
  },
  categoryIndexHeader: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0f6e56',
    marginBottom: 8,
    letterSpacing: 0.5,
    textAlign: 'center'
  },
  categoryIndexGrid: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  categoryIndexItem: {
    width: '48%',
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5
  },
  categoryIndexNum: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#0f6e56',
    width: 20
  },
  categoryIndexText: {
    fontSize: 8,
    color: '#1e293b',
    fontWeight: 'bold'
  },
  categoryIndexCount: {
    fontSize: 7.5,
    color: '#64748b',
    marginLeft: 4
  },

  // Contact Info Box
  contactInfoBox: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: 8,
    padding: 10,
    width: '92%',
    display: 'flex',
    flexDirection: 'column',
    gap: 3
  },
  contactRow: {
    fontSize: 8.5,
    color: '#166534',
    textAlign: 'center',
    lineHeight: 1.3
  },
  confidentialBadge: {
    marginTop: 12,
    fontSize: 8,
    color: '#b45309',
    backgroundColor: '#fef3c7',
    padding: '3px 8px',
    borderRadius: 4,
    fontWeight: 'bold'
  },

  // Running Header & Footer
  header: {
    position: 'absolute',
    top: 15,
    left: 28,
    right: 28,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 5,
    borderBottom: '1px solid #cbd5e1',
    fontSize: 8,
    color: '#64748b'
  },
  headerBrand: {
    fontWeight: 'bold',
    color: '#0f6e56'
  },
  footer: {
    position: 'absolute',
    bottom: 15,
    left: 28,
    right: 28,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 5,
    borderTop: '1px solid #cbd5e1',
    fontSize: 7.5,
    color: '#94a3b8'
  },

  // Category Section Header Banner
  categoryHeaderBanner: {
    width: '100%',
    backgroundColor: '#f0fdf4',
    borderLeft: '4px solid #0f6e56',
    borderTop: '1px solid #dcfce7',
    borderRight: '1px solid #dcfce7',
    borderBottom: '1px solid #dcfce7',
    borderRadius: 4,
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginTop: 12,
    marginBottom: 8,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  categoryHeaderLeft: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  categoryHeaderNumber: {
    fontSize: 8,
    fontWeight: 'bold',
    backgroundColor: '#0f6e56',
    color: '#ffffff',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3
  },
  categoryHeaderTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#064e3b',
    letterSpacing: 0.5
  },
  categoryHeaderCount: {
    fontSize: 8,
    color: '#166534',
    fontWeight: 'bold'
  },

  // Products Grid
  grid: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start'
  },
  card: {
    width: '31.3%',
    marginRight: '3.05%',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 7,
    marginBottom: 10,
    backgroundColor: '#ffffff',
    display: 'flex',
    flexDirection: 'column'
  },
  
  // Studio Image Background Container
  imageWrapper: {
    width: '100%',
    height: 105,
    backgroundColor: '#f1f5f9', // Clean studio grey background
    borderRadius: 6,
    border: '1px solid #e2e8f0',
    marginBottom: 5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5
  },
  productImage: {
    width: '100%',
    height: '100%',
    objectFit: 'contain'
  },

  // Card Content
  badge: {
    fontSize: 6.5,
    backgroundColor: '#0f6e56',
    color: '#ffffff',
    padding: '2px 4px',
    borderRadius: 3,
    marginBottom: 3,
    alignSelf: 'flex-start',
    fontWeight: 'bold'
  },
  productTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 2,
    lineHeight: 1.25,
    maxLines: 2
  },
  productCategory: {
    fontSize: 7,
    color: '#0f6e56',
    fontWeight: 'bold',
    marginBottom: 3
  },
  specRow: {
    fontSize: 6.8,
    color: '#64748b',
    marginBottom: 1.5,
    lineHeight: 1.2
  },
  priceContainer: {
    marginTop: 'auto',
    paddingTop: 4,
    borderTop: '1px dashed #e2e8f0',
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  productPrice: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#047857'
  },
  unitLabel: {
    fontSize: 6.8,
    color: '#94a3b8'
  }
});

// A valid fallback image to prevent crash if product image is empty
const FALLBACK_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

// Specific Category Priority Rules Requested by User:
// 1st: Executive Revolving
// 2nd: Mid Back Revolving
// 3rd: Visitor Chair
// 4th: Stool
// and so on
const CATEGORY_PRIORITY_RULES = [
  {
    key: 'executive_revolving',
    displayName: 'Executive Revolving',
    matches: (cat, name, type) => {
      const c = cat.toLowerCase();
      const n = name.toLowerCase();
      const t = type.toLowerCase();
      const s = `${c} ${n} ${t}`;
      return (
        c === 'executive revolving' ||
        c === 'executive chair' ||
        c === 'executive' ||
        s.includes('executive revolving') ||
        s.includes('high back revolving') ||
        (s.includes('executive') && (s.includes('revolving') || s.includes('chair')))
      );
    }
  },
  {
    key: 'mid_back_revolving',
    displayName: 'Mid Back Revolving',
    matches: (cat, name, type) => {
      const c = cat.toLowerCase();
      const n = name.toLowerCase();
      const t = type.toLowerCase();
      const s = `${c} ${n} ${t}`;
      return (
        c === 'mid back revolving' ||
        c === 'mid back' ||
        c === 'mid-back revolving' ||
        c === 'mid-back' ||
        s.includes('mid back revolving') ||
        s.includes('mid-back revolving') ||
        s.includes('mid back') ||
        s.includes('mid-back') ||
        s.includes('medium back')
      );
    }
  },
  {
    key: 'visitor_chair',
    displayName: 'Visitor Chair',
    matches: (cat, name, type) => {
      const c = cat.toLowerCase();
      const n = name.toLowerCase();
      const t = type.toLowerCase();
      const s = `${c} ${n} ${t}`;
      return (
        c === 'visitor chair' ||
        c === 'visitor' ||
        s.includes('visitor chair') ||
        s.includes('visitor') ||
        s.includes('cantilever') ||
        s.includes('guest chair')
      );
    }
  },
  {
    key: 'stool',
    displayName: 'Stool',
    matches: (cat, name, type) => {
      const c = cat.toLowerCase();
      const n = name.toLowerCase();
      const t = type.toLowerCase();
      const s = `${c} ${n} ${t}`;
      return (
        c === 'stool' ||
        c.includes('stool') ||
        s.includes('stool') ||
        s.includes('bar stool') ||
        s.includes('lab stool') ||
        s.includes('counter stool')
      );
    }
  }
];

// Helper to group products category-wise with strict priority ordering
export const groupProductsCategoryWise = (products = []) => {
  const groups = {};

  products.forEach(product => {
    const cat = (product.category || '').trim();
    const name = (product.title || product.product_name || '').trim();
    const type = (product.product_type || '').trim();

    let assigned = null;
    for (const rule of CATEGORY_PRIORITY_RULES) {
      if (rule.matches(cat, name, type)) {
        assigned = rule.displayName;
        break;
      }
    }

    if (!assigned) {
      if (cat && cat.toLowerCase() !== 'furniture' && cat.toLowerCase() !== 'all') {
        assigned = cat;
      } else if (type && type.toLowerCase() !== 'chair') {
        assigned = type;
      } else {
        assigned = 'Other Furniture & Seating';
      }
    }

    if (!groups[assigned]) {
      groups[assigned] = [];
    }
    groups[assigned].push(product);
  });

  // Strict priority order:
  // 1st: Executive Revolving
  // 2nd: Mid Back Revolving
  // 3rd: Visitor Chair
  // 4th: Stool
  // Followed by standard furniture categories
  const priorityOrder = [
    'Executive Revolving',
    'Mid Back Revolving',
    'Visitor Chair',
    'Counter Chair',
    'Stool',
    'Cafe & Restaurant',
    'Podium',
    'Writing Chair',
    'Office Almirah',
    'Bench-Desk',
    'Mesh Chair',
    'Ergonomic Chair',
    'Library Desk',
    'Conference Chair',
    'Workstation',
    'Cafeteria Chair',
    'Lounge & Sofa'
  ];

  const sortedKeys = Object.keys(groups).sort((a, b) => {
    let indexA = priorityOrder.indexOf(a);
    let indexB = priorityOrder.indexOf(b);

    if (indexA === -1) indexA = 999;
    if (indexB === -1) indexB = 999;

    if (indexA !== indexB) {
      return indexA - indexB;
    }
    return a.localeCompare(b);
  });

  return sortedKeys.map(catName => ({
    name: catName,
    items: groups[catName]
  }));
};

export const CatalogDocument = ({ products = [], logoBase64, showPrice = true }) => {
  const categoryGroups = groupProductsCategoryWise(products);

  return (
    <Document>
      {/* Executive Cover Page */}
      <Page size="A4" style={styles.coverPage}>
        <View style={styles.coverCard}>
          <View style={styles.topAccentBar} />
          {logoBase64 && <Image src={logoBase64} style={styles.logo} />}
          
          <Text style={styles.coverCompany}>AADITYA INDUSTRIES</Text>
          <Text style={styles.coverTitle}>Official Product Catalogue</Text>
          <Text style={styles.coverSubtitle}>
            Executive Revolving • Mid Back • Visitor Chairs • Stools • Library Desks
          </Text>

          <View style={styles.dividerLine} />

          {/* Category Index on Cover */}
          {categoryGroups.length > 0 && (
            <View style={styles.categoryIndexBox}>
              <Text style={styles.categoryIndexHeader}>CATALOGUE SECTIONS & CATEGORIES</Text>
              <View style={styles.categoryIndexGrid}>
                {categoryGroups.map((cat, idx) => (
                  <View key={idx} style={styles.categoryIndexItem}>
                    <Text style={styles.categoryIndexNum}>{String(idx + 1).padStart(2, '0')}.</Text>
                    <Text style={styles.categoryIndexText}>{cat.name}</Text>
                    <Text style={styles.categoryIndexCount}>({cat.items.length})</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.contactInfoBox}>
            <Text style={styles.contactRow}>📍 Works: Aaditya Industries, Industrial Area</Text>
            <Text style={styles.contactRow}>📞 Contact & WhatsApp: +91 62027 59310</Text>
            <Text style={styles.contactRow}>🌐 Website: www.aadityaindustries.online</Text>
          </View>

          {!showPrice ? (
            <Text style={styles.confidentialBadge}>
              * Trade Edition (Prices not displayed in this catalog)
            </Text>
          ) : (
            <Text style={{ fontSize: 7.5, color: '#94a3b8', marginTop: 10 }}>
              * All prices in INR (₹) • Taxes as applicable
            </Text>
          )}
        </View>
      </Page>

      {/* Category-Wise Product Catalog Pages */}
      <Page size="A4" style={styles.page}>
        {/* Running Header */}
        <View style={styles.header} fixed>
          <Text style={styles.headerBrand}>AADITYA INDUSTRIES — PRODUCT CATALOGUE</Text>
          <Text>Category-Wise Seating & Furniture</Text>
        </View>

        {/* Categories Loop */}
        {categoryGroups.map((catGroup, catIdx) => (
          <View key={catIdx} style={{ width: '100%' }}>
            {/* Category Header Banner */}
            <View style={styles.categoryHeaderBanner} wrap={false}>
              <View style={styles.categoryHeaderLeft}>
                <Text style={styles.categoryHeaderNumber}>{String(catIdx + 1).padStart(2, '0')}</Text>
                <Text style={styles.categoryHeaderTitle}>{catGroup.name.toUpperCase()}</Text>
              </View>
              <Text style={styles.categoryHeaderCount}>
                {catGroup.items.length} {catGroup.items.length === 1 ? 'Model' : 'Models'}
              </Text>
            </View>

            {/* 3-Column Products Grid for this category */}
            <View style={styles.grid}>
              {catGroup.items.map((product, pIdx) => {
                const rawImg = (product.images && product.images.length > 0) ? product.images[0] : (product.image_url || '');
                const imgUrl = product.catalogImage || ((rawImg && !rawImg.startsWith('data:image/webp') && !rawImg.endsWith('.webp')) ? rawImg : FALLBACK_IMAGE);
                const priceVal = Number(product.selling_rate || product.price || 0);
                const isThirdInRow = (pIdx + 1) % 3 === 0;

                return (
                  <View 
                    key={product.product_id || product.id || pIdx} 
                    style={[styles.card, isThirdInRow ? { marginRight: 0 } : {}]} 
                    wrap={false}
                  >
                    {/* Studio Framed Image Background */}
                    <View style={styles.imageWrapper}>
                      <Image src={imgUrl} style={styles.productImage} />
                    </View>
                    
                    {product.badge && <Text style={styles.badge}>{product.badge}</Text>}
                    
                    <Text style={styles.productTitle}>
                      {product.title || product.product_name || 'Office Product'}
                    </Text>
                    
                    <Text style={styles.productCategory}>
                      {catGroup.name}
                    </Text>

                    {product.materials && (
                      <Text style={styles.specRow}>
                        Mat: {product.materials.length > 28 ? product.materials.slice(0, 28) + '...' : product.materials}
                      </Text>
                    )}

                    {product.dimensions && (
                      <Text style={styles.specRow}>
                        Dim: {product.dimensions}
                      </Text>
                    )}
                    
                    {showPrice && (
                      <View style={styles.priceContainer}>
                        <Text style={styles.productPrice}>
                          ₹{priceVal.toLocaleString('en-IN')}
                        </Text>
                        <Text style={styles.unitLabel}>
                          / {product.unit || 'Piece'}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        {/* Running Footer */}
        <View style={styles.footer} fixed>
          <Text>Aaditya Industries • www.aadityaindustries.online • Mob: +91 62027 59310</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};
