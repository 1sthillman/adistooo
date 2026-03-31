import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { Toaster } from 'sonner';
import NotificationSystem from './utils/notifications';
import BackgroundNotificationService from './utils/notifications/backgroundNotificationService';

// Mobile optimizasyon
import './utils/mobileOptimizations.css';

// Performans optimizasyonları
import { initPerformanceOptimizations } from './utils/performanceOptimizer';

// Global hata yakalama fonksiyonu
function setupGlobalErrorHandlers() {
  // Bildirim hatalarını engelle - çok önemli
  const originalRequestPermission = Notification.requestPermission;
  // @ts-ignore - bildirim izni isteğini engellemek için orjinal fonksiyonu override ediyoruz
  Notification.requestPermission = function() {
    console.log("Bildirim izni otomatik olarak istenmedi - engellendi");
    // Sanki granted gibi davran ama aslında hiçbir şey isteme
    return Promise.resolve("granted");
  };
  
  // Tüm beklenmeyen hataları yakala
  window.addEventListener('error', (event) => {
    console.error('Global hata yakalandı:', event.error || event.message);
    // Bildirimlere bağlı hataları engelle
    if (
      event.message?.includes('notification') || 
      event.message?.includes('PushNotifications') || 
      event.message?.includes('permission') || 
      event.error?.toString().includes('notification')
    ) {
      console.warn('Bildirim ile ilgili hata engellendi');
      event.preventDefault();
      return true;
    }
  });

  // Promise hataları için
  window.addEventListener('unhandledrejection', (event) => {
    console.error('İşlenmeyen Promise hatası:', event.reason);
    // Bildirimlere bağlı hataları engelle
    if (
      event.reason?.toString().includes('notification') || 
      event.reason?.toString().includes('PushNotifications') || 
      event.reason?.toString().includes('permission')
    ) {
      console.warn('Bildirim Promise hatası engellendi');
      event.preventDefault();
      return true;
    }
  });
}

// Uygulama yüklenirken gerekli sistemleri başlat
async function initializeApp() {
  try {
    // Önce global hata yakalayıcıları ayarla - bildirimleri engelle
    setupGlobalErrorHandlers();
    
    // Performans optimizasyonları
    initPerformanceOptimizations();
    
    // Bildirim sistemini başlat - ama izinleri otomatik olarak isteme
    // Bu bölümü hiç çalıştırmıyoruz
    /*
    try {
      NotificationSystem.initialize();
    } catch (notifError) {
      console.error('Bildirim sistemi başlatılırken hata:', notifError);
    }
    */
    
    console.log('Uygulama başlatıldı - bildirimler devre dışı bırakıldı');
  } catch (error) {
    console.error('Uygulama başlatılırken hata:', error);
    // Ana başlatma hatası olsa bile uygulama çalışmaya devam etmeli
  }
}

// Uygulamayı render etmeden önce başlatma
initializeApp();

// ReactDOM'u yükle
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-right" expand={true} richColors />
  </React.StrictMode>
);