import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

// Bildirim sistemleri için durum takibi
let pushNotificationsInitialized = false;
let localNotificationsInitialized = false;

// Bildirim kanalı ID'si
const NOTIFICATION_CHANNEL_ID = 'adistow-notifications';

// Bildirim türleri
export const NOTIFICATION_TYPES = {
  NEW_ORDER: 'new_order',
  ORDER_READY: 'order_ready',
  ORDER_DELIVERED: 'order_delivered',
  ORDER_SERVED: 'order_served',
  TABLE_TRANSFER: 'table_transfer',
  PAYMENT_RECEIVED: 'payment_received',
  WAITER_CALL: 'waiter_call'
};

export async function initializePushNotifications() {
  // Bildirim sistemini devre dışı bıraktık - hiçbir şey yapma
  console.log('Bildirim sistemi devre dışı bırakıldı');
  return;

  // Aşağıdaki kodlar artık çalışmayacak
  /*
  if (!Capacitor.isNativePlatform()) {
    console.log('Push bildirimleri atlanıyor: Native platform değil');
    return;
  }
  
  if (pushNotificationsInitialized && localNotificationsInitialized) {
    console.log('Bildirimler zaten başlatılmış');
    return;
  }
  
  await new Promise(resolve => setTimeout(resolve, 2000));

  try {
    // Global hata yakalama - tüm bildirim hatalarını yakala ve uygulamanın çökmesini engelle
  */
  /*
    window.addEventListener('error', (event) => {
      if (event.message.includes('notification') || event.message.includes('PushNotifications')) {
        console.error('Push bildirimlerinde hata yakalandı:', event);
        event.preventDefault(); // Hatayı engelle ve uygulamanın çökmesini önle
        return true;
      }
    });

    // Unhandled promise rejection hatalarını da yakala
    window.addEventListener('unhandledrejection', (event) => {
      if (event.reason && (
          (typeof event.reason.message === 'string' && 
           (event.reason.message.includes('notification') || 
            event.reason.message.includes('PushNotifications'))) ||
          event.reason.toString().includes('PushNotifications')
      )) {
        console.error('Push bildirimleri promise hatası yakalandı:', event.reason);
        event.preventDefault();
        return true;
      }
    });

    console.log('Push bildirimler için listeners ayarlanıyor...');
    
    // Önce listener'ları ayarla - bu adım her zaman güvenli olmalı
    safelySetupListeners();
    
    // Önce Local Notifications'ı başlat (daha az sorun çıkarır)
    try {
      if (!localNotificationsInitialized) {
        console.log('Local Notifications başlatılıyor...');
        
        // Local Notifications için kanal oluştur
        await LocalNotifications.createChannel({
          id: NOTIFICATION_CHANNEL_ID,
          name: 'ADİSTOW Bildirimleri',
          description: 'ADİSTOW uygulaması bildirimleri',
          importance: 5, // Yüksek önem
          visibility: 1, // Kilit ekranında göster
          sound: 'new_order.wav',
          vibration: true,
          lights: true
        });
        
        // Local Notifications izinlerini kontrol et
        const localPermStatus = await LocalNotifications.checkPermissions();
        console.log('Local Notifications izin durumu:', localPermStatus.display);
        
        if (localPermStatus.display !== 'granted') {
          // İzin iste
          const localPermResult = await LocalNotifications.requestPermissions();
          console.log('Local Notifications izin sonucu:', localPermResult.display);
        }
        
        localNotificationsInitialized = true;
        console.log('Local Notifications başarıyla başlatıldı');
      }
    } catch (localNotifError) {
      console.error('Local Notifications başlatılırken hata:', localNotifError);
      // Hata olsa bile devam et
    }
    
    // Sonra Push Notifications'ı başlat
    try {
      if (!pushNotificationsInitialized) {
        console.log('Push Notifications başlatılıyor...');
        
        // Notification sistemini güvenli bir şekilde kontrol et
        const notificationsAvailable = await checkNotificationsAvailable();
        if (!notificationsAvailable) {
          console.log('Push bildirim sistemi kullanılamıyor, sadece Local Notifications kullanılacak');
        } else {
          // Notification izinleri sorgula
          const permStatus = await PushNotifications.checkPermissions();
          console.log('Mevcut Push Notification izin durumu:', permStatus.receive);
          
          // Bildirim izni iste
          console.log('Push bildirimleri için izin isteniyor...');
          const permissionStatus = await PushNotifications.requestPermissions();
          
          if (permissionStatus.receive === 'granted') {
            console.log('Push Notification izni verildi, kaydediliyor...');
            await PushNotifications.register();
            console.log('Push Notifications başarıyla kaydedildi');
          } else {
            console.log('Push Notification izni reddedildi, sadece Local Notifications kullanılacak');
          }
          
          pushNotificationsInitialized = true;
          console.log('Push Notifications başarıyla başlatıldı');
        }
      }
    } catch (pushNotifError) {
      console.error('Push Notifications başlatılırken hata:', pushNotifError);
      console.log('Push Notifications başlatılamadı, sadece Local Notifications kullanılacak');
    }
    
    console.log('Bildirim sistemleri başlatıldı');
  */
  /* catch (error) {
    console.error('Push bildirimlerini başlatırken kritik hata:', error);
    // Hatayı gizle ama loglayalım
  } */
}

// Notification sisteminin kullanılabilir olup olmadığını kontrol et
async function checkNotificationsAvailable() {
  try {
    // Basit bir kontrol çağrısı yap
    await PushNotifications.checkPermissions();
    return true;
  } catch (e) {
    return false;
  }
}

// Listener'ları güvenli bir şekilde ayarla
function safelySetupListeners() {
  try {
    // Push Notifications listeners
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push bildirimi alındı:', notification);
    });
    
    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      console.log('Push bildirimine tıklandı:', notification);
    });
    
    // Local Notifications listeners
    LocalNotifications.addListener('localNotificationReceived', (notification) => {
      console.log('Local bildirim alındı:', notification);
    });
    
    LocalNotifications.addListener('localNotificationActionPerformed', (notification) => {
      console.log('Local bildirime tıklandı:', notification);
    });
    
    // Uygulama durum değişikliği listener'ı
    App.addListener('appStateChange', ({ isActive }) => {
      console.log('Uygulama durum değişikliği:', isActive ? 'aktif' : 'arka planda');
    });

    console.log('Tüm bildirim listener\'ları başarıyla ayarlandı');
  } catch (e) {
    console.error('Listener ayarlanırken hata:', e);
  }
}

// Bildirimleri daha sonra etkinleştirmek için manuel metot
// Bu metot direkt kullanıcı butona tıkladığında çağrılabilir
export async function manuallyRequestNotifications() {
  // Bildirimleri devre dışı bıraktık - izin istemeyi engelliyoruz
  console.log('Bildirim isteme devre dışı bırakıldı - işlem atlanıyor');
  return true; // Her zaman başarılı dön - sanki izin alınmış gibi
}

// Local bildirim göndermek için yardımcı fonksiyon
export async function showLocalNotification(title: string, body: string, id: number = Math.floor(Math.random() * 10000), data: any = {}) {
  // Bildirimleri devre dışı bıraktık - sadece konsola logla ama hiçbir şey yapma
  console.log('Bildirim gösterme devre dışı:', title, body);
  return true; // Her zaman başarılı dön
}

