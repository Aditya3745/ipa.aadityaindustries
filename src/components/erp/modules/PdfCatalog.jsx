import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    paddingTop: 45,
    paddingBottom: 45,
    paddingHorizontal: 30,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica'
  },
  coverPage: {
    padding: 40,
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
    padding: 35,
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
    marginBottom: 20
  },
  logo: {
    width: 180,
    maxHeight: 70,
    objectFit: 'contain',
    marginBottom: 20
  },
  coverCompany: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#064e3b',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 6
  },
  coverTitle: {
    fontSize: 16,
    color: '#0f172a',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 6
  },
  coverSubtitle: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 1.4
  },
  dividerLine: {
    width: '80%',
    height: 1,
    backgroundColor: '#e2e8f0',
    marginBottom: 20
  },
  contactInfoBox: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 12,
    width: '90%',
    display: 'flex',
    flexDirection: 'column',
    gap: 4
  },
  contactRow: {
    fontSize: 9,
    color: '#334155',
    textAlign: 'center',
    lineHeight: 1.3
  },
  confidentialBadge: {
    marginTop: 15,
    fontSize: 8.5,
    color: '#b45309',
    backgroundColor: '#fef3c7',
    padding: '4px 10px',
    borderRadius: 4,
    fontWeight: 'bold'
  },

  // Running Header & Footer
  header: {
    position: 'absolute',
    top: 15,
    left: 30,
    right: 30,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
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
    left: 30,
    right: 30,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTop: '1px solid #cbd5e1',
    fontSize: 8,
    color: '#94a3b8'
  },

  // Products Grid
  grid: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10
  },
  card: {
    width: '31.5%', // 3 columns
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    backgroundColor: '#ffffff',
    display: 'flex',
    flexDirection: 'column'
  },
  
  // Studio Image Background Container
  imageWrapper: {
    width: '100%',
    height: 110,
    backgroundColor: '#f1f5f9', // Clean studio grey background
    borderRadius: 6,
    border: '1px solid #e2e8f0',
    marginBottom: 6,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    position: 'relative'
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
    padding: '2px 5px',
    borderRadius: 3,
    marginBottom: 4,
    alignSelf: 'flex-start',
    fontWeight: 'bold'
  },
  productTitle: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 2,
    lineHeight: 1.25,
    maxLines: 2
  },
  productCategory: {
    fontSize: 7.5,
    color: '#0f6e56',
    fontWeight: 'bold',
    marginBottom: 4
  },
  specRow: {
    fontSize: 7,
    color: '#64748b',
    marginBottom: 2,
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
    fontSize: 10.5,
    fontWeight: 'bold',
    color: '#047857'
  },
  unitLabel: {
    fontSize: 7,
    color: '#94a3b8'
  }
});

// A valid fallback image to prevent crash if product image is empty
const FALLBACK_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

export const CatalogDocument = ({ products = [], logoBase64, showPrice = true }) => (
  <Document>
    {/* Executive Cover Page */}
    <Page size="A4" style={styles.coverPage}>
      <View style={styles.coverCard}>
        <View style={styles.topAccentBar} />
        {logoBase64 && <Image src={logoBase64} style={styles.logo} />}
        
        <Text style={styles.coverCompany}>AADITYA INDUSTRIES</Text>
        <Text style={styles.coverTitle}>Official Product Catalogue</Text>
        <Text style={styles.coverSubtitle}>
          Ergonomic Office Chairs • Modular Library Desks • Workstations • Seating Solutions
        </Text>

        <View style={styles.dividerLine} />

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
          <Text style={{ fontSize: 8, color: '#94a3b8', marginTop: 12 }}>
            * All prices in INR (₹) • Taxes as applicable
          </Text>
        )}
      </View>
    </Page>

    {/* Product Catalog Pages */}
    <Page size="A4" style={styles.page}>
      {/* Running Header */}
      <View style={styles.header} fixed>
        <Text style={styles.headerBrand}>AADITYA INDUSTRIES — PRODUCT CATALOGUE</Text>
        <Text>Furniture & Seating Solutions</Text>
      </View>

      {/* 3-Column Products Grid with Studio Framed Image Background */}
      <View style={styles.grid}>
        {products.map((product, index) => {
          const rawImg = (product.images && product.images.length > 0) ? product.images[0] : (product.image_url || '');
          const imgUrl = product.catalogImage || ((rawImg && !rawImg.startsWith('data:image/webp') && !rawImg.endsWith('.webp')) ? rawImg : FALLBACK_IMAGE);
          const priceVal = Number(product.selling_rate || product.price || 0);

          return (
            <View key={product.product_id || product.id || index} style={styles.card} wrap={false}>
              {/* Studio Framed Image Background */}
              <View style={styles.imageWrapper}>
                <Image src={imgUrl} style={styles.productImage} />
              </View>
              
              {product.badge && <Text style={styles.badge}>{product.badge}</Text>}
              
              <Text style={styles.productTitle}>
                {product.title || product.product_name || 'Office Product'}
              </Text>
              
              <Text style={styles.productCategory}>
                {product.category || 'Office Furniture'}
              </Text>

              {product.materials && (
                <Text style={styles.specRow}>
                  Mat: {product.materials.length > 30 ? product.materials.slice(0, 30) + '...' : product.materials}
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

      {/* Running Footer */}
      <View style={styles.footer} fixed>
        <Text>Aaditya Industries • www.aadityaindustries.online • Mob: +91 62027 59310</Text>
        <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  </Document>
);
