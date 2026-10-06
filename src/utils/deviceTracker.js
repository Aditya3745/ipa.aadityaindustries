import { supabase } from '../supabase';
import { Capacitor } from '@capacitor/core';

// Generate or retrieve persistent device ID
export const getDeviceId = () => {
  let deviceId = localStorage.getItem('aaditya_device_id');
  if (!deviceId) {
    deviceId = 'DEV-' + Math.random().toString(36).substring(2, 9).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('aaditya_device_id', deviceId);
  }
  return deviceId;
};

// Detect OS, Browser, Device Type and Details
export const getDeviceInfo = async () => {
  const ua = navigator.userAgent || '';
  let os = 'Unknown OS';
  let browser = 'Unknown Browser';
  let deviceType = 'Desktop';
  let deviceName = 'PC / Workstation';

  // 1. Detect OS
  if (/windows nt 10.0/i.test(ua)) os = 'Windows 10/11';
  else if (/windows nt 6.3/i.test(ua)) os = 'Windows 8.1';
  else if (/windows nt 6.1/i.test(ua)) os = 'Windows 7';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone/i.test(ua)) os = 'iOS (iPhone)';
  else if (/ipad/i.test(ua)) os = 'iOS (iPad)';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  // 2. Detect Device Type
  const isMobile = /mobile|android|iphone|ipod/i.test(ua) || (window.innerWidth <= 768);
  const isTablet = /ipad|tablet/i.test(ua) || (window.innerWidth > 768 && window.innerWidth <= 1024 && navigator.maxTouchPoints > 1);

  if (isTablet) deviceType = 'Tablet';
  else if (isMobile) deviceType = 'Mobile';
  else deviceType = 'Desktop';

  // 3. Detect Browser / APK Client
  if (Capacitor.isNativePlatform()) {
    browser = 'Aaditya Industries Mobile APK';
  } else if (/edg/i.test(ua)) {
    browser = 'Microsoft Edge';
  } else if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) {
    browser = 'Google Chrome';
  } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
    browser = 'Apple Safari';
  } else if (/firefox|fxios/i.test(ua)) {
    browser = 'Mozilla Firefox';
  } else if (/opr|opera/i.test(ua)) {
    browser = 'Opera';
  }

  // 4. Formulate User-Friendly Device Name
  if (Capacitor.isNativePlatform()) {
    deviceName = `Aaditya APK App (${os})`;
  } else if (deviceType === 'Mobile') {
    deviceName = `${os} Phone (${browser})`;
  } else if (deviceType === 'Tablet') {
    deviceName = `${os} Tablet (${browser})`;
  } else {
    deviceName = `${os} Computer (${browser})`;
  }

  // 5. Fetch IP and Approx City/State Location (with 2.5s fallback)
  let ipAddress = 'Local / Direct';
  let location = 'India';

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data.ip) ipAddress = data.ip;
      if (data.city && data.region) {
        location = `${data.city}, ${data.region}, ${data.country_name || 'India'}`;
      } else if (data.country_name) {
        location = data.country_name;
      }
    }
  } catch {
    // Fallback if network blocked or slow
    try {
      const res2 = await fetch('https://api.ipify.org?format=json');
      if (res2.ok) {
        const d2 = await res2.json();
        if (d2.ip) ipAddress = d2.ip;
      }
    } catch {
      // Keep defaults
    }
  }

  return {
    deviceId: getDeviceId(),
    deviceName,
    deviceType,
    os,
    browser,
    ipAddress,
    location,
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    userAgent: ua
  };
};

// Log or update a login session
export const recordLoginSession = async (userEmailOrIdentifier = 'Admin') => {
  try {
    const info = await getDeviceInfo();
    const now = new Date().toISOString();

    const sessionData = {
      device_id: info.deviceId,
      user_identifier: userEmailOrIdentifier || 'Admin',
      device_name: info.deviceName,
      device_type: info.deviceType,
      os: info.os,
      browser: info.browser,
      ip_address: info.ipAddress,
      location: info.location,
      screen_resolution: info.screenResolution,
      login_time: now,
      last_active: now,
      is_active: true
    };

    // 1. Save to Local Storage Cache
    let localSessions = [];
    try {
      localSessions = JSON.parse(localStorage.getItem('aaditya_device_sessions') || '[]');
    } catch {
      localSessions = [];
    }

    // Update existing device or prepend new session
    const existingIndex = localSessions.findIndex(s => s.device_id === info.deviceId);
    if (existingIndex >= 0) {
      localSessions[existingIndex] = {
        ...localSessions[existingIndex],
        ...sessionData,
        last_active: now
      };
    } else {
      localSessions.unshift({
        id: 'sess_' + Date.now(),
        ...sessionData
      });
    }

    // Keep max 50 sessions in cache
    localSessions = localSessions.slice(0, 50);
    localStorage.setItem('aaditya_device_sessions', JSON.stringify(localSessions));

    // 2. Sync to Supabase table if available
    try {
      const { error } = await supabase.from('user_sessions').upsert([sessionData], { onConflict: 'device_id' });
      if (error) {
        console.warn('Supabase user_sessions sync info:', error.message);
      }
    } catch (e) {
      console.warn('Supabase session record caught:', e);
    }

    return sessionData;
  } catch (err) {
    console.error('Failed to record login session:', err);
    return null;
  }
};

// Fetch all recorded sessions
export const fetchDeviceSessions = async () => {
  let sessions = [];
  const currentDeviceId = getDeviceId();

  // Try fetching from Supabase first
  try {
    const { data, error } = await supabase
      .from('user_sessions')
      .select('*')
      .order('last_active', { ascending: false });

    if (!error && data && data.length > 0) {
      sessions = data;
    }
  } catch (e) {
    console.warn('Supabase fetch failed, falling back to local cache', e);
  }

  // If Supabase empty or failed, use local storage
  if (sessions.length === 0) {
    try {
      sessions = JSON.parse(localStorage.getItem('aaditya_device_sessions') || '[]');
    } catch {
      sessions = [];
    }
  }

  // Ensure current device is present and marked
  const hasCurrent = sessions.some(s => s.device_id === currentDeviceId);
  if (!hasCurrent) {
    const now = new Date().toISOString();
    const currentFallback = {
      id: 'current_sess',
      device_id: currentDeviceId,
      user_identifier: localStorage.getItem('adminEmail') || 'Admin User',
      device_name: `${navigator.platform || 'Current'} Device`,
      device_type: window.innerWidth <= 768 ? 'Mobile' : 'Desktop',
      os: navigator.platform || 'Unknown OS',
      browser: 'Web Browser',
      ip_address: 'Direct Session',
      location: 'Local / Current Device',
      login_time: now,
      last_active: now,
      is_active: true
    };
    sessions.unshift(currentFallback);
  }

  return sessions.map(s => ({
    ...s,
    is_current_device: s.device_id === currentDeviceId
  }));
};

// Terminate / Log out a specific device session
export const terminateDeviceSession = async (deviceId) => {
  const currentDeviceId = getDeviceId();

  // Update local storage
  try {
    let localSessions = JSON.parse(localStorage.getItem('aaditya_device_sessions') || '[]');
    localSessions = localSessions.map(s => {
      if (s.device_id === deviceId) {
        return { ...s, is_active: false, last_active: new Date().toISOString() };
      }
      return s;
    });
    localStorage.setItem('aaditya_device_sessions', JSON.stringify(localSessions));
  } catch (e) {
    console.error('Error updating local sessions:', e);
  }

  // Update Supabase
  try {
    await supabase
      .from('user_sessions')
      .update({ is_active: false, last_active: new Date().toISOString() })
      .eq('device_id', deviceId);
  } catch (e) {
    console.warn('Supabase session terminate error:', e);
  }

  // If terminating current device, perform local logout
  if (deviceId === currentDeviceId) {
    localStorage.removeItem('adminEmail');
    localStorage.removeItem('adminPassword');
    window.location.href = '/admin';
  }

  return true;
};
