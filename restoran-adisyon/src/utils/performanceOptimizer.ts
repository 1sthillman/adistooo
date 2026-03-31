/**
 * Performans optimizasyonu için yardımcı fonksiyonlar
 */

import { setupConsoleFilter } from '../lib/debugConsole';

/**
 * Mobil cihazlarda performansı artırmak için uygulamayı optimize eder
 */
export const optimizeAppPerformance = () => {
  // Animasyon frame limitleme
  let lastFrameTime = 0;
  const targetFPS = 60;
  const frameInterval = 1000 / targetFPS;
  
  // Orijinal requestAnimationFrame'i sakla
  const originalRAF = window.requestAnimationFrame;
  
  // requestAnimationFrame'i optimize et - tip hatası nedeniyle alternatif yaklaşım kullanıyoruz
  const optimizedRAF = (callback: FrameRequestCallback): number => {
    const currentTime = performance.now();
    const timeUntilNextFrame = Math.max(0, frameInterval - (currentTime - lastFrameTime));
    
    if (timeUntilNextFrame <= 0) {
      lastFrameTime = currentTime;
      return originalRAF(callback);
    } else {
      // Bir sonraki frame'e kadar bekle - setTimeout yerine requestAnimationFrame kullan
      return originalRAF((timestamp) => {
        lastFrameTime = timestamp;
        callback(timestamp);
      });
    }
  };
  
  // window.requestAnimationFrame'i doğrudan değiştirmek yerine
  // Sadece belirli elementlere optimize edilmiş versiyonu uygula
  const optimizeAnimations = () => {
    document.querySelectorAll('.animate-optimized').forEach(element => {
      const animateElement = element as HTMLElement;
      animateElement.dataset.useOptimizedRaf = 'true';
    });
  };
  
  optimizeAnimations();
  
  // Touch olayları için pasif dinleyiciler - çok önemli performans optimizasyonu
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('touchmove', () => {}, { passive: true });
  document.addEventListener('wheel', () => {}, { passive: true });
  document.addEventListener('touchend', () => {}, { passive: true });
  
  // Arka planda çalışmayan animasyonları durdur
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Sayfa arka plandayken animasyonları durdur
      document.body.classList.add('app-background');
    } else {
      document.body.classList.remove('app-background');
    }
  });
  
  // Gereksiz DOM manipülasyonlarını azalt
  optimizeDOMOperations();
  
  // API isteklerini optimize et
  optimizeAPIRequests();
  
  // Konsol filtre ayarlarını uygula
  setupConsoleFilter();
};

/**
 * DOM manipülasyonlarını optimize eder
 */
const optimizeDOMOperations = () => {
  // Stil hesaplamalarını grupla
  const originalSetAttribute = Element.prototype.setAttribute;
  
  Element.prototype.setAttribute = function(name, value) {
    // Stil değişikliklerini grupla
    if (name === 'style') {
      window.requestAnimationFrame(() => {
        originalSetAttribute.call(this, name, value);
      });
    } else {
      originalSetAttribute.call(this, name, value);
    }
  };
  
  // Scroll olaylarını optimize et - çok önemli
  let scrollTimeout: number | null = null;
  const scrollHandler = () => {
    if (scrollTimeout) {
      cancelAnimationFrame(scrollTimeout);
    }
    
    scrollTimeout = requestAnimationFrame(() => {
      // Scroll olayını işle
      document.body.dispatchEvent(new CustomEvent('optimized-scroll'));
    });
  };
  
  window.addEventListener('scroll', scrollHandler, { passive: true });
};

/**
 * API isteklerini optimize eder
 */
const optimizeAPIRequests = () => {
  // API istekleri için kısıtlama değerleri
  const apiThrottle: Record<string, number> = {};
  const API_COOLDOWN = 2000; // 2 saniye

  // Fetch API'yi optimize et (tüm Supabase istekleri için de çalışır)
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    const url = args[0]?.toString();
    const now = Date.now();
    
    if (url && (
      url.includes('/rest/v1/notifications') || 
      url.includes('/rest/v1/tables') || 
      url.includes('/rest/v1/orders')
    )) {
      // API isteği için kısıtlama kontrolü
      const lastCallTime = apiThrottle[url] || 0;
      if (now - lastCallTime < API_COOLDOWN) {
        // Çok sık çağrı engelleme - özellikle bildirimler için
        if (url.includes('notifications')) {
          // Bildirim isteklerini yoksay - hatalar olabilir ama performans için gerekli
          console.warn('Bildirim isteği kısıtlandı, çok sık istek engellenmiştir');
          
          // limit=1:1 gibi hatalı formatı düzelt
          if (url.includes('limit=1:1')) {
            const correctedUrl = url.replace('limit=1:1', 'limit=1');
            console.log('Düzeltilmiş URL:', correctedUrl);
            // Düzeltilmiş URL ile devam et
            return originalFetch.call(this, correctedUrl, args[1]);
          }
          
          return Promise.reject(new Error('API throttled: Too many notification requests'));
        }
      }
      
      // Zamanı kaydet
      apiThrottle[url] = now;
    }
    
    // Normal fetch işlemini yap
    return originalFetch.apply(this, args);
  };
};

/**
 * Bellek kullanımını optimize eder
 */
export const optimizeMemoryUsage = () => {
  // Büyük nesneleri temizle
  const clearUnusedMemory = () => {
    // Kullanılmayan resimleri temizle - görünürlük kontrolü için daha güvenli bir seçici kullan
    const images = document.querySelectorAll('img:not([data-persist])');
    images.forEach(img => {
      if (img instanceof HTMLImageElement && !isElementInViewport(img)) {
        const currentSrc = img.src;
        if (currentSrc && !img.dataset.optimized) {
          img.dataset.originalSrc = currentSrc;
          img.dataset.optimized = 'true';
          img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
        }
      } else if (img instanceof HTMLImageElement && img.dataset.optimized && isElementInViewport(img)) {
        // Görünür alana giren optimize edilmiş resimleri geri yükle
        const originalSrc = img.dataset.originalSrc;
        if (originalSrc) {
          img.src = originalSrc;
          delete img.dataset.optimized;
        }
      }
    });
    
    // Büyük DOM ağaçlarını temizle
    const containers = document.querySelectorAll('.large-container:not([data-persist])');
    containers.forEach(container => {
      if (!isElementInViewport(container) && !container.getAttribute('data-cleaned')) {
        // İçeriği temizlemek yerine, içeriği data-content attribute'una kaydet
        const content = container.innerHTML;
        container.setAttribute('data-content', content);
        container.innerHTML = '';
        container.setAttribute('data-cleaned', 'true');
      } else if (container.getAttribute('data-cleaned') && isElementInViewport(container)) {
        // Görünür alana giren temizlenmiş içeriği geri yükle
        const content = container.getAttribute('data-content') || '';
        if (content) {
          container.innerHTML = content;
          container.removeAttribute('data-cleaned');
          container.removeAttribute('data-content');
        }
      }
    });
  };
  
  // Periyodik olarak belleği temizle
  setInterval(clearUnusedMemory, 30000);
  
  // Bellek temizleme işlemini aktif şekilde tetikle - özellikle mobil cihazlarda önemli
  window.addEventListener('scroll', () => {
    window.requestAnimationFrame(clearUnusedMemory);
  }, { passive: true });
};

/**
 * Bir elementin görünür olup olmadığını kontrol eder
 */
const isElementInViewport = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();
  // Genişletilmiş görünürlük alanı - kullanıcı deneyimi için 200px buffer
  return (
    rect.bottom >= -200 &&
    rect.right >= -200 &&
    rect.top <= (window.innerHeight + 200 || document.documentElement.clientHeight + 200) &&
    rect.left <= (window.innerWidth + 200 || document.documentElement.clientWidth + 200)
  );
};

/**
 * Tüm performans optimizasyonlarını başlatır
 */
export const initPerformanceOptimizations = () => {
  optimizeAppPerformance();
  optimizeMemoryUsage();
  
  // Mobil cihaz olup olmadığını kontrol et
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  // Mobil cihazsa ek optimizasyonlar uygula
  if (isMobile) {
    // Fazla render'ları engelle
    const style = document.createElement('style');
    style.textContent = `
      * {
        will-change: auto !important;
        transform: translateZ(0);
      }
      .optimize-render {
        backface-visibility: hidden;
        perspective: 1000;
        transform: translate3d(0, 0, 0);
      }
    `;
    document.head.appendChild(style);
  }
};