// backwardCompatibility.ts
// Eski bildirim sistemiyle uyumluluk için köprü kodları

import { 
  sendNotification, 
  setUserRole as setManagerUserRole,
  type UserRole
} from './notificationManager';
import { type NotificationType } from './backgroundNotificationService';

// Eski yerlerdeki import ifadelerini bozmamak için eski fonksiyonları dışa aktar
export function playNotificationSound(
  type: NotificationType, 
  volume: number = 1.0, 
  broadcast: boolean = true, 
  tableNumber?: number
): Promise<boolean> {
  return sendNotification(type, tableNumber, {
    playSound: true,
    showToast: true,
    broadcastToOthers: broadcast
  });
}

// Eski bildirimler için toast göster
export function showInAppNotification(type: NotificationType, tableNumber?: number): void {
  sendNotification(type, tableNumber, {
    playSound: false,
    showToast: true,
    broadcastToOthers: false
  });
}

// Rol ayarlama fonksiyonu
export function setUserRole(role: UserRole): void {
  setManagerUserRole(role);
}

// Bildirim türleri ve rol eşleştirmeleri için eski tanımlar
export const notificationRoleMap: Record<NotificationType, UserRole[]> = {
  'new_order': ['kitchen', 'admin'],
  'order_ready': ['waiter', 'admin'],
  'order_delivered': ['kitchen', 'admin'],
  'order_served': ['kitchen', 'admin', 'waiter'],
  'table_transfer': ['waiter', 'admin'],
  'payment_received': ['waiter', 'admin', 'cashier'],
  'waiter_call': ['waiter', 'admin'],
  'add_to_cart': ['waiter', 'admin']
};

// Eski ses dosyası yolları
export const notificationSounds: Record<NotificationType, string> = {
  'new_order': '/audio/new_order.mp3',
  'order_ready': '/audio/order_ready.mp3',
  'order_delivered': '/audio/order_delivered.mp3',
  'order_served': '/audio/order_served.mp3',
  'table_transfer': '/audio/table_transfer.mp3',
  'payment_received': '/audio/payment_received.mp3',
  'waiter_call': '/audio/waiter_call.mp3',
  'add_to_cart': '/audio/add_to_cart.mp3'
};

// Eski bildirim başlıkları
export function getBildirimBasligi(type: NotificationType): string {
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

// Eski bildirim içerikleri
export function getBildirimIcerigi(type: NotificationType): string {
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

// Eski addNotificationToDatabase fonksiyonu - artık sendNotification kullanılıyor
export async function addNotificationToDatabase(type: NotificationType, tableNumber?: number): Promise<void> {
  // Yeni sistemle entegrasyon - broadcastToOthers=true ile veritabanına kayıt yapılacak
  await sendNotification(type, tableNumber, { 
    playSound: false, 
    showToast: false, 
    broadcastToOthers: true 
  });
}