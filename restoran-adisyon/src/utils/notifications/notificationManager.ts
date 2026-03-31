// notificationManager.ts
// Merkezi bildirim yönetim sistemi

import { Capacitor } from '@capacitor/core';
import { showBackgroundNotification, type NotificationType } from './backgroundNotificationService';
import { supabase } from '../../lib/supabase';
import { safeCapacitorCall } from '../safeCapacitorRunner';

// Kullanıcı rolleri
export type UserRole = 'admin' | 'waiter' | 'kitchen' | 'cashier' | 'customer';

// Bildirim seçenekleri
export interface NotificationOptions {
  playSound?: boolean;
  showToast?: boolean;
  broadcastToOthers?: boolean;
  volumeLevel?: number;
}

// Mevcut kullanıcı rolü
let currentUserRole: UserRole = 'admin';

// Performans için bildirim debounce
const notificationDebounce = new Map<string, number>();
const DEBOUNCE_DELAY = 2000; // 2 saniye

/**
 * Bildirim sistemini başlat
 */
export async function initializeNotificationSystem(
  userRole: UserRole = 'admin'
): Promise<boolean> {
  try {
    // Kullanıcı rolünü ayarla
    setUserRole(userRole);
    
    // Arka plan bildirim sistemini başlat - güvenli çağrı
    if (Capacitor.isNativePlatform()) {
      try {
        const { initializeBackgroundNotifications } = await import('./backgroundNotificationService');
        // Safe olarak çağır
        await safeCapacitorCall(async () => {
          await initializeBackgroundNotifications();
        });
      } catch (e) {
        console.error('Arka plan bildirimleri başlatılırken hata:', e);
        // Hata olsa bile devam et
      }
    }
    
    return true;
  } catch (error) {
    console.error('Bildirim sistemi başlatılırken hata:', error);
    return false;
  }
}

/**
 * Kullanıcı rolünü ayarla
 */
export function setUserRole(role: UserRole): void {
  currentUserRole = role;
}

/**
 * Ses çal ve/veya bildirim göster
 */
export async function sendNotification(
  type: NotificationType, 
  tableNumber?: number,
  options: NotificationOptions = {}
): Promise<boolean> {
  const {
    playSound = true,
    showToast = true,
    broadcastToOthers = false,
    volumeLevel = 1.0
  } = options;
  
  // Debounce kontrolü - aynı bildirim türü için belirli bir süre içinde birden fazla bildirim engellenir
  const debounceKey = `${type}_${tableNumber || 'global'}`;
  const now = Date.now();
  const lastNotificationTime = notificationDebounce.get(debounceKey) || 0;
  
  if (now - lastNotificationTime < DEBOUNCE_DELAY) {
    // Son bildirimden bu yana yeterince zaman geçmedi, bu bildirimi atla
    return true;
  }
  
  // Bu bildirimin zamanını kaydet
  notificationDebounce.set(debounceKey, now);
  
  try {
    // Bildirim sesi çal
    if (playSound) {
      playSound_internal(type, volumeLevel);
    }
    
    // Toast bildirim göster
    if (showToast) {
      showToast_internal(type, tableNumber);
    }
    
    // Diğer kullanıcılara bildirim gönder (veritabanı aracılığıyla)
    if (broadcastToOthers) {
      await addNotificationToDatabase_internal(type, tableNumber);
    }
    
    return true;
  } catch (error) {
    console.error('Bildirim gönderilirken hata:', error);
    return false;
  }
}

/**
 * Bildirim sesi çal (dahili fonksiyon)
 */
function playSound_internal(type: NotificationType, volume: number = 1.0): void {
  try {
    const audioPath = `/audio/${type}.mp3`;
    const audio = new Audio(audioPath);
    audio.volume = volume;
    audio.play().catch(() => {
      // Hata mesajı log'a yazılmıyor (sessiz fail)
    });
  } catch (error) {
    // Hata mesajı log'a yazılmıyor (sessiz fail)
  }
}

/**
 * Toast bildirim göster (dahili fonksiyon)
 */
function showToast_internal(type: NotificationType, tableNumber?: number): void {
  // Burada uygulama içi toast bildirimlerini göstermek için
  // uygulamanın toast sistemiyle entegrasyon yapılacak
  const message = tableNumber 
    ? `Masa ${tableNumber}: ${getNotificationMessage(type)}` 
    : getNotificationMessage(type);
  
  // Console log kaldırıldı
}

/**
 * Bildirim başlığı al
 */
function getNotificationTitle(type: NotificationType): string {
  switch (type) {
    case 'new_order': return 'Yeni Sipariş!';
    case 'order_ready': return 'Sipariş Hazır!';
    case 'order_delivered': return 'Sipariş Teslim Alındı';
    case 'order_served': return 'Sipariş Servis Edildi';
    case 'table_transfer': return 'Masa Değişikliği';
    case 'payment_received': return 'Ödeme Alındı';
    case 'waiter_call': return 'Garson Çağrısı';
    case 'add_to_cart': return 'Sepete Eklendi';
    default: return 'Bildirim';
  }
}

/**
 * Bildirim mesajı al
 */
function getNotificationMessage(type: NotificationType): string {
  switch (type) {
    case 'new_order': return 'Yeni bir sipariş geldi. İşleme almak için tıklayın.';
    case 'order_ready': return 'Sipariş hazır, servise alınabilir.';
    case 'order_delivered': return 'Sipariş teslim alındı.';
    case 'order_served': return 'Sipariş servis edildi.';
    case 'table_transfer': return 'Masa değişikliği yapıldı.';
    case 'payment_received': return 'Ödeme başarıyla alındı.';
    case 'waiter_call': return 'Garson çağrısı var!';
    case 'add_to_cart': return 'Ürün sepete eklendi.';
    default: return 'Yeni bildirim var.';
  }
}

/**
 * Bildirim veritabanına ekle (dahili fonksiyon)
 */
async function addNotificationToDatabase_internal(
  type: NotificationType, 
  tableNumber?: number
): Promise<void> {
  try {
    // Restaurant_id değerini al
    const restaurantId = localStorage.getItem('current_restaurant_id');
    
    if (!restaurantId) {
      return; // Restaurant ID yoksa işlemi durdur
    }
    
    // Supabase'e bildirim ekle - restaurant_id parametresi eklenmiştir
    const { error } = await supabase
      .from('notifications')
      .insert({
        type: type,
        table_number: tableNumber || null,
        created_at: new Date().toISOString(),
        read: false,
        restaurant_id: restaurantId // Bu parametre kritik öneme sahip
      });
    
    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Bildirim veritabanına eklenirken hata:', error);
  }
}

export default {
  initialize: initializeNotificationSystem,
  sendNotification,
  setUserRole
};