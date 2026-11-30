import { supabase } from '../supabase';

const STORAGE_KEY = 'aaditya_cloud_rate_master';

export const DEFAULT_RATE_MASTER = {
  baggas: 33,           // Baggas Board per sq ft
  mdf: 60,              // MDF Board per sq ft
  labourSeat: 200,      // Labour cost per desk seat
  labourLocker: 200,    // Labour cost per locker
  extraSeat: 200,       // Extra material per desk seat
  extraLocker: 200,     // Extra material per locker
  margin: 20,           // Default Margin %
  marginType: 'percent', // 'percent' | 'rate'
  marginRate: 500,      // Default Margin Rate (₹/seat)
  gst: 0,               // Default GST %
  advance: 50,          // Default Advance %
  transport: 0,         // Import transport per sheet
  fixedCost: 0          // Other fixed cost
};

/**
 * Get current cached rates synchronously (for instant UI render without loading flash)
 */
export function getCachedRateMaster() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_RATE_MASTER, ...parsed };
    }
  } catch (err) {
    console.warn('Error reading cached rate master:', err);
  }
  return { ...DEFAULT_RATE_MASTER };
}

/**
 * Fetch latest Rate Master from Cloud Supabase (atomic sequence_manager storage)
 */
export async function fetchMasterRates() {
  try {
    const { data, error } = await supabase
      .from('sequence_manager')
      .select('*')
      .eq('seq_name', 'CONFIG_RATE_MASTER')
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.warn('Could not fetch cloud rate master:', error);
      return getCachedRateMaster();
    }

    if (data && data.description) {
      try {
        const cloudRates = JSON.parse(data.description);
        const merged = { ...DEFAULT_RATE_MASTER, ...cloudRates };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      } catch (parseErr) {
        console.warn('Malformed rate master json in cloud:', parseErr);
      }
    }
  } catch (err) {
    console.warn('Network error fetching master rates:', err);
  }
  return getCachedRateMaster();
}

/**
 * Save updated Rate Master to Supabase cloud and update local cache
 */
export async function saveMasterRates(newRates) {
  const merged = { ...DEFAULT_RATE_MASTER, ...newRates };
  const payloadStr = JSON.stringify(merged);

  try {
    const { error } = await supabase
      .from('sequence_manager')
      .upsert(
        [
          {
            seq_name: 'CONFIG_RATE_MASTER',
            current_val: 1,
            description: payloadStr
          }
        ],
        { onConflict: 'seq_name' }
      );

    if (error) {
      throw error;
    }

    // Save to local cache
    localStorage.setItem(STORAGE_KEY, payloadStr);

    // Broadcast update event across open tabs / components
    window.dispatchEvent(new CustomEvent('aaditya:rate-master-updated', { detail: merged }));

    return { success: true, rates: merged };
  } catch (err) {
    console.error('Failed to save master rates to cloud:', err);
    // Still update locally as fallback
    localStorage.setItem(STORAGE_KEY, payloadStr);
    window.dispatchEvent(new CustomEvent('aaditya:rate-master-updated', { detail: merged }));
    return { success: false, error: err.message, rates: merged };
  }
}
