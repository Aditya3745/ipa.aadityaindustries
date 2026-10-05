import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

export const shareProduct = async (product) => {
  try {
    const displayTitle = product.title || product.product_name || 'Product';
    const displayImages = product.images || (product.image_url ? [product.image_url] : []);
    const imageUrl = displayImages.length > 0 ? displayImages[0] : null;
    let shareUrl = null;
    let webFile = null;

    if (imageUrl) {
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      if (Capacitor.isNativePlatform()) {
        // Download image and write to cache on Native devices (Android/iOS)
        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
        });

        const fileName = `shared_${Date.now()}.jpg`;
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache
        });
        shareUrl = result.uri; // Native Share uses 'url' for local file paths
      } else {
        // On Web, prepare a File object to share directly without a link
        webFile = new File([blob], `product_${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' });
      }
    }

    let shareText = `Check out the ${displayTitle}!\n\n`;
    if (product.materials) shareText += `Materials: ${product.materials}\n`;
    if (product.dimensions) shareText += `Dimensions: ${product.dimensions}\n`;
    if (product.weight_capacity) shareText += `Capacity: ${product.weight_capacity}\n`;
    if (product.colors) shareText += `Colors: ${product.colors}\n`;

    if (Capacitor.isNativePlatform()) {
      await Share.share({
        text: shareText,
        url: shareUrl || undefined, // Local file URI that Native Android turns into an image attachment
        dialogTitle: 'Share Product',
      });
    } else {
      // Web Fallback
      if (navigator.share) {
        const shareData = {
          text: shareText,
        };
        
        // If the browser supports sharing files, attach the actual image file
        if (webFile && navigator.canShare && navigator.canShare({ files: [webFile] })) {
          shareData.files = [webFile];
        }
        
        await navigator.share(shareData);
      } else {
        alert('Sharing is not supported on this device/browser.');
      }
    }
    return true;
  } catch (error) {
    console.error('Error sharing product:', error);
    return false;
  }
};

export const shareMultipleProducts = async (products, showPrice = true) => {
  if (!products || products.length === 0) return false;

  try {
    let shareText = '';
    const filesArray = [];
    const nativeFileUris = [];

    // Process each product and prepare its text + image File
    for (let idx = 0; idx < products.length; idx++) {
      const p = products[idx];
      const title = p.title || p.product_name || `Product ${idx + 1}`;
      const price = p.selling_rate || p.price;

      shareText += `${idx + 1}. ${title}\n`;
      if (showPrice && price) {
        shareText += `Price: ₹${Number(price).toLocaleString('en-IN')}\n`;
      }
      if (p.materials) shareText += `Material: ${p.materials}\n`;
      if (p.dimensions) shareText += `Dimensions: ${p.dimensions}\n`;
      if (p.description) shareText += `${p.description}\n`;
      shareText += `\n`;

      const displayImages = p.images || (p.image_url ? [p.image_url] : []);
      const imageUrl = displayImages.length > 0 ? displayImages[0] : null;

      if (imageUrl) {
        try {
          let blob;
          if (imageUrl.startsWith('data:image')) {
            const base64Data = imageUrl.split(',')[1];
            const mimeMatch = imageUrl.match(/^data:(image\/[a-zA-Z+]+);base64,/);
            const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            blob = new Blob([byteArray], { type: mimeType });
          } else {
            const res = await fetch(imageUrl);
            blob = await res.blob();
          }

          const fileExt = blob.type.split('/')[1] || 'jpeg';
          const fileName = `product_${idx + 1}_${Date.now()}.${fileExt}`;

          if (Capacitor.isNativePlatform()) {
            const base64Data = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.readAsDataURL(blob);
              reader.onloadend = () => resolve(reader.result);
              reader.onerror = reject;
            });

            const result = await Filesystem.writeFile({
              path: fileName,
              data: base64Data,
              directory: Directory.Cache
            });
            nativeFileUris.push(result.uri);
          } else {
            const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
            filesArray.push(file);
          }
        } catch (imgErr) {
          console.error(`Failed to fetch image for product ${title}:`, imgErr);
        }
      }
    }

    shareText = shareText.trim();

    if (Capacitor.isNativePlatform()) {
      if (nativeFileUris.length > 0) {
        await Share.share({
          text: shareText,
          files: nativeFileUris,
          dialogTitle: `Share ${products.length} Products`
        });
      } else {
        await Share.share({
          text: shareText,
          dialogTitle: `Share ${products.length} Products`
        });
      }
      return true;
    } else {
      // Web Share API
      if (navigator.share) {
        const shareData = { text: shareText };
        if (filesArray.length > 0 && navigator.canShare && navigator.canShare({ files: filesArray })) {
          shareData.files = filesArray;
        }
        await navigator.share(shareData);
        return true;
      } else {
        // Fallback for browsers without Web Share API
        const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
        window.open(whatsappUrl, '_blank');
        return true;
      }
    }
  } catch (error) {
    if (error.name === 'AbortError') return true; // User cancelled share
    console.error('Error sharing multiple products:', error);
    throw error;
  }
};


