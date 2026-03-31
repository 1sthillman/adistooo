// notificationCleaner.ts
// Bildirim tablosunu temizleme işlemleri

import { supabase } from '../lib/supabase';

// Bildirim temizleme için geçecek süre (milisaniye cinsinden)
const NOTIFICATION_CLEANUP_DELAY = 3 * 60 * 1000; // 3 dakika

// Bildirim temizleme işleminin çalışma aralığı (milisaniye cinsinden)
const CLEANUP_CHECK_INTERVAL = 60 * 1000; // 1 dakika

// Temizleme işlemi için zamanlayıcı ID
let cleanupIntervalId: number | null = null;

// Son temizleme zamanı
let lastCleanupTime = 0;

/**
 * Belirli bir süre önce oluşturulan bildirimleri temizler
 * @returns Promise<number> - Silinen bildirim sayısı
 */
export async function cleanupOldNotifications(): Promise<number> {
  try {
    // Restaurant ID'yi al
    const restaurantId = localStorage.getItem('current_restaurant_id');
    
    if (!restaurantId) {
      console.log('Restaurant ID bulunamadı, bildirim temizleme işlemi atlanıyor');
      return 0;
    }
    
    // Şu anki zamandan 3 dakika önceki zamanı hesapla
    const cutoffTime = new Date(Date.now() - NOTIFICATION_CLEANUP_DELAY).toISOString();
    
    console.log(`${cutoffTime} tarihinden önce oluşturulan bildirimler temizleniyor...`);
    
    // Eski bildirimleri sil
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('restaurant_id', restaurantId)
      .lt('created_at', cutoffTime);
    
    if (error) {
      console.error('Bildirim temizleme hatası:', error);
      return 0;
    }
    
    // Silinen bildirim sayısını bilemiyoruz, bu nedenle genel bir mesaj yazdırıyoruz
    console.log('Eski bildirimler temizlendi');
    
    // Son temizleme zamanını güncelle
    lastCleanupTime = Date.now();
    
    return 0; // Silinen sayıyı bilemediğimiz için 0 dönüyoruz
  } catch (error) {
    console.error('Bildirim temizleme işlemi sırasında hata:', error);
    return 0;
  }
}

/**
 * Yeni bir bildirim eklendiğinde otomatik olarak silinmesi için zamanlayıcı oluşturur
 * @param notificationId Bildirim ID'si
 */
export function scheduleNotificationDeletion(notificationId: string): void {
  setTimeout(async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);
      
      if (error) {
        console.error(`${notificationId} ID'li bildirim silinirken hata:`, error);
      } else {
        console.log(`${notificationId} ID'li bildirim otomatik olarak silindi`);
      }
    } catch (err) {
      console.error(`${notificationId} ID'li bildirim silinirken beklenmeyen hata:`, err);
    }
  }, NOTIFICATION_CLEANUP_DELAY);
}

/**
 * Periyodik olarak eski bildirimleri temizleyen işlemi başlatır
 */
export function startNotificationCleanupService(): void {
  // Eğer zaten çalışıyorsa, tekrar başlatma
  if (cleanupIntervalId !== null) {
    console.log('Bildirim temizleme servisi zaten çalışıyor');
    return;
  }
  
  console.log('Bildirim temizleme servisi başlatılıyor...');
  
  // İlk temizleme işlemini hemen yap
  cleanupOldNotifications().then(count => {
    console.log('İlk temizleme işlemi tamamlandı');
  });
  
  // Periyodik temizleme işlemini başlat
  cleanupIntervalId = window.setInterval(() => {
    // Son temizlemeden bu yana en az 30 saniye geçtiyse temizle
    if (Date.now() - lastCleanupTime > 30000) {
      cleanupOldNotifications().catch(err => {
        console.error('Periyodik temizleme işlemi sırasında hata:', err);
      });
    }
  }, CLEANUP_CHECK_INTERVAL);
  
  console.log('Bildirim temizleme servisi başlatıldı');
}

/**
 * Bildirim temizleme servisini durdurur
 */
export function stopNotificationCleanupService(): void {
  if (cleanupIntervalId !== null) {
    window.clearInterval(cleanupIntervalId);
    cleanupIntervalId = null;
    console.log('Bildirim temizleme servisi durduruldu');
  }
}

/**
 * Bildirim temizleme servisinin durumunu kontrol eder
 * @returns boolean - Servis çalışıyorsa true, aksi halde false
 */
export function isNotificationCleanupServiceRunning(): boolean {
  return cleanupIntervalId !== null;
}
