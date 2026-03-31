// backgroundNotificationService.ts
// Arka planda ve kilitli ekranda bildirim gösterme servisi

import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Importance } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';

// Bildirim türleri
export type NotificationType = 
  | 'new_order'           // Yeni sipariş bildirimi (mutfak)
  | 'order_ready'         // Sipariş hazır bildirimi (garson)
  | 'order_delivered'     // Sipariş teslim alındı bildirimi
  | 'order_served'        // Sipariş servis edildi bildirimi
  | 'table_transfer'      // Masa değiştirme bildirimi / Köz isteme
  | 'payment_received'    // Ödeme alındı bildirimi
  | 'waiter_call'         // Garson çağırma bildirimi
  | 'add_to_cart';        // Sepete ürün ekleme bildirimi

// Bildirim kanalları
const NOTIFICATION_CHANNELS = {
  DEFAULT: 'adistow-notifications',
  ORDERS: 'adistow-orders',
  WAITER: 'adistow-waiter',
  PAYMENT: 'adistow-payment'
};

// Bildirim öncelikleri
const NOTIFICATION_PRIORITIES = {
  HIGH: 5 as Importance,
  MEDIUM: 4 as Importance,
  LOW: 3 as Importance
};

// Bildirim ses dosyaları
const NOTIFICATION_SOUNDS = {
  'new_order': 'new_order',
  'order_ready': 'order_ready',
  'order_delivered': 'order_delivered',
  'order_served': 'order_served',
  'table_transfer': 'table_transfer',
  'payment_received': 'payment_received',
  'waiter_call': 'waiter_call',
  'add_to_cart': 'add_to_cart'
};

// Bildirim başlıkları
const NOTIFICATION_TITLES = {
  'new_order': 'Yeni Sipariş!',
  'order_ready': 'Sipariş Hazır!',
  'order_delivered': 'Sipariş Teslim Alındı',
  'order_served': 'Sipariş Servis Edildi',
  'table_transfer': 'Masa Değişikliği',
  'payment_received': 'Ödeme Alındı',
  'waiter_call': 'Garson Çağrısı',
  'add_to_cart': 'Sepete Eklendi'
};

// Bildirim içerikleri
const NOTIFICATION_BODIES = {
  'new_order': 'Yeni bir sipariş geldi. İşleme almak için tıklayın.',
  'order_ready': 'Sipariş hazır, servise alınabilir.',
  'order_delivered': 'Sipariş teslim alındı.',
  'order_served': 'Sipariş servis edildi.',
  'table_transfer': 'Masa değişikliği yapıldı.',
  'payment_received': 'Ödeme başarıyla alındı.',
  'waiter_call': 'Garson çağrısı var!',
  'add_to_cart': 'Ürün sepete eklendi.'
};

// Durum değişkenler
let notificationsInitialized = false;
let appIsActive = true;
let permissionsRequested = false;

/**
 * Arka plan bildirim servisini başlat
 */
export async function initializeBackgroundNotifications(): Promise<boolean> {
  // Bildirimleri tamamen devre dışı bıraktık
  console.log('Arka plan bildirim sistemi devre dışı bırakıldı');
  return true;
  
  /* 
  // Aşağıdaki kodlar artık çalışmayacak
  if (!Capacitor.isNativePlatform()) {
    console.log('Arka plan bildirimleri atlanıyor: Native platform değil');
    setupWebPushNotifications();
    return false;
  }

  try {
    // Uygulama durum değişikliği dinleyicisi ekle
    App.addListener('appStateChange', ({ isActive }) => {
      appIsActive = isActive;
      console.log('Uygulama durumu değişti:', isActive ? 'aktif' : 'arka planda');
    });

    // Bildirim kanallarını oluştur
    await createNotificationChannels();
    
    // Bildirim dinleyicileri ayarla - izinlerden önce
    setupNotificationListeners();
    
    // İzinler daha önce istendiyse tekrar isteme
    if (!permissionsRequested) {
      // Bildirim izinlerini kontrol et ve iste - güvenli bir şekilde
      try {
        const permissionResult = await requestNotificationPermissions();
        permissionsRequested = true;
        
        if (permissionResult) {
          console.log('Bildirim izinleri alındı');
          notificationsInitialized = true;
        } else {
          console.log('Bildirim izinleri alınamadı');
        }
      } catch (permError) {
        console.error('Bildirim izinleri istenirken hata:', permError);
        // İzin hatası olsa bile devam et
        notificationsInitialized = true;
      }
    } else {
      console.log('Bildirim izinleri daha önce istendi, tekrar istenmiyor');
      notificationsInitialized = true;
    }
    
    return notificationsInitialized;
  } catch (error) {
    console.error('Arka plan bildirim servisi başlatılırken hata:', error);
    // Hata olsa bile bazı işlevleri çalıştırmaya devam et
    notificationsInitialized = true;
    return false;
  }
  */
}

/**
 * Bildirim kanallarını oluştur
 */
async function createNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    // Ana bildirim kanalı
    await LocalNotifications.createChannel({
      id: NOTIFICATION_CHANNELS.DEFAULT,
      name: 'ADİSTOW Bildirimleri',
      description: 'ADİSTOW uygulaması genel bildirimleri',
      importance: NOTIFICATION_PRIORITIES.MEDIUM,
      visibility: 1, // Kilitli ekranda göster
      sound: 'new_order',
      vibration: true,
      lights: true
    });

    // Sipariş bildirimleri kanalı
    await LocalNotifications.createChannel({
      id: NOTIFICATION_CHANNELS.ORDERS,
      name: 'Sipariş Bildirimleri',
      description: 'Sipariş ile ilgili bildirimleri gösterir',
      importance: NOTIFICATION_PRIORITIES.HIGH,
      visibility: 1, // Kilitli ekranda göster
      sound: 'new_order',
      vibration: true,
      lights: true
    });

    // Garson çağrı bildirimleri kanalı
    await LocalNotifications.createChannel({
      id: NOTIFICATION_CHANNELS.WAITER,
      name: 'Garson Çağrı Bildirimleri',
      description: 'Garson çağrıları için acil bildirimler',
      importance: NOTIFICATION_PRIORITIES.HIGH,
      visibility: 1, // Kilitli ekranda göster
      sound: 'waiter_call',
      vibration: true,
      lights: true
    });

    // Ödeme bildirimleri kanalı
    await LocalNotifications.createChannel({
      id: NOTIFICATION_CHANNELS.PAYMENT,
      name: 'Ödeme Bildirimleri',
      description: 'Ödeme işlemleri ile ilgili bildirimler',
      importance: NOTIFICATION_PRIORITIES.MEDIUM,
      visibility: 1, // Kilitli ekranda göster
      sound: 'payment_received',
      vibration: true,
      lights: true
    });

    console.log('Bildirim kanalları başarıyla oluşturuldu');
  } catch (error) {
    console.error('Bildirim kanalları oluşturulurken hata:', error);
  }
}

/**
 * Bildirim izinlerini iste
 */
async function requestNotificationPermissions(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return requestWebNotificationPermissions();
  }

  try {
    // Local Notifications izinleri - güvenli bir şekilde iste
    try {
      const localPermStatus = await LocalNotifications.checkPermissions();
      
      if (localPermStatus.display !== 'granted') {
        const localPermResult = await LocalNotifications.requestPermissions();
        console.log('Local Notifications izin sonucu:', localPermResult.display);
      }
    } catch (localError) {
      console.error('Local Notifications izni kontrol edilirken hata:', localError);
      // Hata olsa bile devam et
    }

    // Push Notifications izinleri - güvenli bir şekilde iste
    try {
      // Önce izin kontrolü yap
      const pushPermStatus = await PushNotifications.checkPermissions();
      
      if (pushPermStatus.receive !== 'granted') {
        // İzin iste
        const pushPermResult = await PushNotifications.requestPermissions();
        console.log('Push Notifications izin sonucu:', pushPermResult.receive);
        
        // İzin verildiyse kayıt ol
        if (pushPermResult.receive === 'granted') {
          // Kayıt işlemini güvenli bir şekilde yap
          try {
            await PushNotifications.register();
            console.log('Push Notifications başarıyla kaydedildi');
          } catch (registerError) {
            console.error('Push Notifications kaydı sırasında hata:', registerError);
          }
        }
      } else {
        // İzin zaten varsa kayıt ol
        try {
          await PushNotifications.register();
        } catch (registerError) {
          console.error('Push Notifications kaydı sırasında hata:', registerError);
        }
      }
    } catch (pushError) {
      console.error('Push Notifications izni isterken hata:', pushError);
      // Hata olsa bile devam et
    }

    return true;
  } catch (error) {
    console.error('Bildirim izinleri istenirken hata:', error);
    return false;
  }
}

/**
 * Web tarayıcılarında bildirim izinleri iste
 */
async function requestWebNotificationPermissions(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.log('Bu tarayıcı bildirim desteği sunmuyor');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
}

/**
 * Bildirim dinleyicilerini ayarla
 */
function setupNotificationListeners(): void {
  if (Capacitor.isNativePlatform()) {
    try {
      // Push Notifications listeners
      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Push bildirimi alındı:', notification);
        handleIncomingNotification(notification);
      });
      
      PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('Push bildirimine tıklandı:', notification);
        handleNotificationAction(notification);
      });
      
      // Local Notifications listeners
      LocalNotifications.addListener('localNotificationReceived', (notification) => {
        console.log('Local bildirim alındı:', notification);
      });
      
      LocalNotifications.addListener('localNotificationActionPerformed', (notification) => {
        console.log('Local bildirime tıklandı:', notification);
        handleNotificationAction(notification);
      });
      
      console.log('Bildirim dinleyicileri başarıyla ayarlandı');
    } catch (listenerError) {
      console.error('Bildirim dinleyicileri ayarlanırken hata:', listenerError);
    }
  }
}

/**
 * Web tarayıcıları için push bildirimleri ayarla
 */
function setupWebPushNotifications(): void {
  if (!('serviceWorker' in navigator)) {
    console.log('Service Worker desteklenmiyor');
    return;
  }

  navigator.serviceWorker.ready.then((registration) => {
    console.log('Service Worker hazır, web push bildirimleri için hazırlanıyor');
  });
}

/**
 * Gelen bildirimleri işle
 */
function handleIncomingNotification(notification: any): void {
  // Uygulama arka plandaysa veya kapalıysa local bildirim göster
  if (!appIsActive) {
    const notificationType = notification.data?.type as NotificationType;
    const tableNumber = notification.data?.tableNumber;
    
    if (notificationType) {
      showBackgroundNotification(notificationType, tableNumber);
    }
  }
}

/**
 * Bildirim aksiyonlarını işle
 */
function handleNotificationAction(notification: any): void {
  // Bildirime tıklandığında yapılacak işlemler
  console.log('Bildirim aksiyonu:', notification);
  
  // Uygulama açıksa ilgili sayfaya yönlendir
  // Bu kısım uygulama özelinde değişecektir
}

/**
 * Arka planda veya kilitli ekranda bildirim göster
 */
export async function showBackgroundNotification(
  type: NotificationType, 
  tableNumber?: number,
  extraData: any = {}
): Promise<boolean> {
  // Bildirimleri devre dışı bıraktık
  console.log('Bildirim devre dışı:', type, tableNumber || '');
  return true;

  /* 
  try {
    const title = NOTIFICATION_TITLES[type];
    const body = tableNumber ? 
      `Masa ${tableNumber}: ${NOTIFICATION_BODIES[type]}` : 
      NOTIFICATION_BODIES[type];
    
    // Bildirim kanalını belirle
    let channelId = NOTIFICATION_CHANNELS.DEFAULT;
    if (type === 'new_order' || type === 'order_ready') {
      channelId = NOTIFICATION_CHANNELS.ORDERS;
    } else if (type === 'waiter_call') {
      channelId = NOTIFICATION_CHANNELS.WAITER;
    } else if (type === 'payment_received') {
      channelId = NOTIFICATION_CHANNELS.PAYMENT;
    }

    // Bildirim ID'si oluştur (benzersiz olması için)
    const notificationId = Math.floor(Math.random() * 100000);
    
    if (Capacitor.isNativePlatform()) {
      try {
        // En basit bildirim ayarlarıyla dene
        await LocalNotifications.schedule({
          notifications: [
            {
              title: title,
              body: body,
              id: notificationId,
              channelId: channelId
            }
          ]
        });
        console.log(`Basit bildirim başarıyla gönderildi: ${type}`);
        return true;
      } catch (simpleNotificationError) {
        console.error('Basit bildirim gönderilirken hata:', simpleNotificationError);
        return false;
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      // Web tarayıcılarında Web Notifications API kullan
      const notification = new Notification(title, {
        body: body,
        icon: '/icons/notification-icon.png',
        badge: '/icons/badge-icon.png',
        tag: type,
        data: {
          ...extraData,
          type: type,
          tableNumber: tableNumber
        },
        requireInteraction: type === 'waiter_call' // Garson çağrısı için etkileşim gereksin
      });
      
      notification.onclick = function() {
        window.focus();
        this.close();
      };
    }
    
    console.log(`${type} bildirimi gönderildi (arka plan/kilitli ekran)`);
    return true;
  */
  /* catch (error) {
    console.error('Arka plan bildirimi gönderilirken hata:', error);
    return false;
  } */
}

/**
 * Bildirim göster (uygulama aktif veya arka planda olmasına bakılmaksızın)
 */
export async function showNotification(
  type: NotificationType, 
  tableNumber?: number,
  options: {
    forceBackground?: boolean,
    extraData?: any
  } = {}
): Promise<boolean> {
  const { forceBackground = false, extraData = {} } = options;
  
  // Uygulama arka plandaysa veya kilitli ekranda bildirim göster
  if (!appIsActive || forceBackground) {
    return showBackgroundNotification(type, tableNumber, extraData);
  }
  
  // Uygulama aktifse normal bildirim sistemini kullan
  // Bu kısım uygulamanın mevcut bildirim sistemine bağlanacak
  // Burada sadece başarılı olduğunu varsayıyoruz
  console.log(`${type} bildirimi gönderildi (uygulama aktif)`);
  return true;
}

/**
 * Bildirim sistemini kapat
 */
export function shutdownNotificationService(): void {
  if (Capacitor.isNativePlatform()) {
    try {
      // Dinleyicileri temizle
      PushNotifications.removeAllListeners();
      LocalNotifications.removeAllListeners();
      App.removeAllListeners();
    } catch (error) {
      console.error('Bildirim servisi kapatılırken hata:', error);
    }
  }
  
  notificationsInitialized = false;
  console.log('Bildirim servisi kapatıldı');
}

export default {
  initialize: initializeBackgroundNotifications,
  showNotification,
  showBackgroundNotification,
  shutdown: shutdownNotificationService
};