/**
 * Debug konsol fonksiyonları
 * Bu fonksiyonlar, uygulama içindeki hata ayıklama işlemlerini kolaylaştırmak için kullanılır
 */

// Geliştirme ortamı kontrolü
const isDevelopment = process.env.NODE_ENV === 'development';
// Native platform kontrolü (Android/iOS - mobilden konsol log'larını kaldırmak için)
const isNative = window.location.protocol === 'capacitor:' || 
                window.location.protocol === 'file:' ||
                /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(navigator.userAgent.toLowerCase());

/**
 * Konsola renkli ve detaylı log yazdırmak için kullanılır
 * Sadece geliştirme ortamında çalışır ve mobil platformlarda çalışmaz
 */
export const debugLog = (message: string, data?: any, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
  // Native platformda ve üretim ortamında log yazdırma
  if (isNative || !isDevelopment) return;
  
  const styles = {
    info: 'color: #3b82f6; font-weight: bold;',
    success: 'color: #10b981; font-weight: bold;',
    warning: 'color: #f59e0b; font-weight: bold;',
    error: 'color: #ef4444; font-weight: bold;',
  }
  
  const prefix = {
    info: '🔵 INFO',
    success: '✅ SUCCESS',
    warning: '⚠️ WARNING',
    error: '❌ ERROR',
  }
  
  // Sadece error ve warning durumlarında log yazdır
  if (type === 'error' || type === 'warning') {
    console.log(`%c${prefix[type]} ${message}`, styles[type])
    if (data !== undefined) {
      console.log(data)
    }
  }
}

/**
 * Fonksiyon çağrılarını izlemek için kullanılır
 * Sadece hata durumunda log yazdırır
 */
export function traceFunction<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  fnName: string
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  return async (...args: Parameters<T>): Promise<ReturnType<T>> => {
    try {
      // Başlangıç logunu kaldırdık
      const result = await fn(...args)
      // Başarı logunu kaldırdık
      return result
    } catch (error) {
      // Sadece hata durumunda log yazdır
      debugLog(`${fnName} hata ile sonuçlandı`, error, 'error')
      throw error
    }
  }
}

/**
 * localStorage'ı kontrol etmek için kullanılır
 * Sadece geliştirme ortamında log yazdırır
 */
export const checkLocalStorage = () => {
  try {
    const user = localStorage.getItem('user')
    const restaurant = localStorage.getItem('restaurant')
    const auth = localStorage.getItem('auth')
    
    // Log kaldırıldı
    
    return {
      user: user ? JSON.parse(user) : null,
      restaurant: restaurant ? JSON.parse(restaurant) : null,
      auth
    }
  } catch (error) {
    // Sadece hata durumunda log yazdır
    debugLog('LocalStorage kontrolü sırasında hata', error, 'error')
    return null
  }
}

// Log filtreleme için yeni metod
export const setupConsoleFilter = () => {
  if (isNative) {
    // Mobil cihazlarda konsol çıktısını filtrele
    const originalConsoleLog = console.log;
    const originalConsoleInfo = console.info;
    const originalConsoleWarn = console.warn;
    
    // Error ve önemli log'lar hariç diğerlerini gizle
    console.log = function(...args) {
      // Sadece kritik mesajları göster
      const message = args[0];
      if (typeof message === 'string' && 
         (message.includes('ERROR') || 
          message.includes('CRITICAL') ||
          message.includes('hata') ||
          message.includes('fail'))) {
        originalConsoleLog.apply(console, args);
      }
      // Diğer log'ları gizle
    };
    
    console.info = function(...args) {
      // Info mesajlarını tamamen gizle
    };
    
    console.warn = function(...args) {
      // Sadece önemli uyarıları göster
      const message = args[0];
      if (typeof message === 'string' && 
         (message.includes('WARNING') || 
          message.includes('CRITICAL'))) {
        originalConsoleWarn.apply(console, args);
      }
    };
  }
};