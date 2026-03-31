// audioNotifications.ts
// Sesli bildirim sistemi

// Sesli bildirim mesajları kaldırıldı

/**
 * Ses dosyalarının bulunduğu klasör
 * Tüm ses dosyaları public/audio klasöründe bulunmalıdır
 */
// Ses dosyalarının bulunduğu klasör - tam URL kullanarak
const AUDIO_PATH = typeof window !== 'undefined' ? window.location.origin + '/audio' : '/audio';

// Önceden yüklenmiş ses dosyaları
const preloadedSounds: Partial<Record<NotificationType | 'default_notification', HTMLAudioElement>> = {};

/**
 * Bildirim türleri ve ilgili ses dosyaları
 */
export type NotificationType = 
  | 'new_order'           // Yeni sipariş bildirimi (mutfak)
  | 'order_ready'         // Sipariş hazır bildirimi (garson)
  | 'order_delivered'     // Sipariş teslim alındı bildirimi
  | 'order_served'        // Sipariş servis edildi bildirimi
  | 'table_transfer'      // Masa değiştirme bildirimi / Köz isteme
  | 'payment_received'    // Ödeme alındı bildirimi
  | 'waiter_call'         // Garson çağırma bildirimi
  | 'add_to_cart'         // Sepete ürün ekleme bildirimi

// Kullanıcı rollerine göre bildirim türleri
export type UserRole = 'waiter' | 'kitchen' | 'cashier' | 'admin'

// Her bildirim türünün hangi rollere gönderileceği
export const notificationRoleMap: Record<NotificationType, UserRole[]> = {
  'add_to_cart': ['waiter', 'admin'],
  'new_order': ['kitchen', 'admin'],
  'order_ready': ['waiter', 'admin'],
  'order_delivered': ['waiter', 'admin'], // Tüm garsonlara bildirim gönder
  'order_served': ['cashier', 'waiter', 'admin'], // Hem kasiyer hem garsona bildirim gönder
  'table_transfer': ['waiter', 'cashier', 'admin'],
  'payment_received': ['waiter', 'admin'], // Ödeme alındığında garsona bildirim gönder
  'waiter_call': ['waiter', 'admin']
}

/**
 * Her bildirim türü için ses dosyası eşleştirmeleri
 */
const notificationSounds: Record<NotificationType, string> = {
  'add_to_cart': `${AUDIO_PATH}/add_to_cart.mp3`,
  'new_order': `${AUDIO_PATH}/new_order.mp3`,
  'order_ready': `${AUDIO_PATH}/order_ready.mp3`,
  'order_delivered': `${AUDIO_PATH}/order_delivered.mp3`,
  'order_served': `${AUDIO_PATH}/order_served.mp3`,
  'table_transfer': `${AUDIO_PATH}/koz_isteme.mp3`,
  'payment_received': `${AUDIO_PATH}/payment_received.mp3`,
  'waiter_call': `${AUDIO_PATH}/waiter_call.mp3`
};

// Aktif çalan bildirim sesleri
const activeNotificationSounds: HTMLAudioElement[] = [];

// Mevcut kullanıcı rolü - varsayılan olarak admin
let currentUserRole: UserRole = 'admin';

// Bildirim ses seviyesi - varsayılan olarak 0.7 (70%)
let notificationVolume = 0.7;

/**
 * Kullanıcı rolünü ayarla
 * @param role Kullanıcı rolü
 */
export function setUserRole(role: UserRole): void {
  currentUserRole = role;
  console.log(`Bildirim kullanıcı rolü ayarlandı: ${role}`);
}

/**
 * Bildirim ses seviyesini ayarla
 * @param volume Ses seviyesi (0-1 arasında)
 */
export function setNotificationVolume(volume: number): void {
  notificationVolume = Math.min(1, Math.max(0, volume));
  console.log(`Bildirim ses seviyesi ayarlandı: ${notificationVolume}`);
}

// Bildirim başlıkları
function getBildirimBasligi(type: NotificationType): string {
  switch (type) {
    case 'new_order': return 'Yeni Sipariş';
    case 'order_ready': return 'Sipariş Hazır';
    case 'order_delivered': return 'Sipariş Teslim Alındı';
    case 'order_served': return 'Sipariş Servis Edildi';
    case 'table_transfer': return 'Masa Değişikliği';
    case 'payment_received': return 'Ödeme Alındı';
    case 'waiter_call': return 'Garson Çağrısı';
    case 'add_to_cart': return 'Sepete Eklendi';
    default: return 'Bildirim';
  }
}

// Bildirim içerikleri
function getBildirimIcerigi(type: NotificationType): string {
  switch (type) {
    case 'new_order': return 'Yeni bir sipariş geldi.';
    case 'order_ready': return 'Sipariş hazır, servise alınabilir.';
    case 'order_delivered': return 'Sipariş teslim alındı.';
    case 'order_served': return 'Sipariş servis edildi.';
    case 'table_transfer': return 'Masa değişikliği yapıldı.';
    case 'payment_received': return 'Ödeme başarıyla alındı.';
    case 'waiter_call': return 'Garson çağrısı var!';
    case 'add_to_cart': return 'Ürün sepete eklendi.';
    default: return 'İşlem için tıklayın.';
  }
}

// Son çalınan bildirim zamanını takip etmek için
const lastNotifications: Record<NotificationType, number> = {
  'add_to_cart': 0,
  'new_order': 0,
  'order_ready': 0,
  'order_delivered': 0,
  'order_served': 0,
  'table_transfer': 0,
  'payment_received': 0,
  'waiter_call': 0
};

// Uygulama başlangıç zamanı - geçmiş bildirimleri filtrelemek için
const APP_START_TIME = Date.now();

// Aynı bildirimin tekrar çalınması için gereken minimum süre (ms)
const MIN_NOTIFICATION_INTERVAL = 5000; // 5 saniye

// Uygulama içi bildirim gösterme fonksiyonu
// Sonner toast kütüphanesini kullanıyoruz
import { toast } from 'sonner';
import { scheduleNotificationDeletion } from './notificationCleaner';

export function showInAppNotification(type: NotificationType, tableNumber?: number): void {
  // Bildirim başlığı ve içeriği
  const title = getBildirimBasligi(type);
  const body = tableNumber ? 
    `Masa ${tableNumber}: ${getBildirimIcerigi(type)}` : 
    getBildirimIcerigi(type);
  
  console.log(`Uygulama içi bildirim: ${title} - ${body}`);
  
  // Bildirim türüne göre farklı ikonlar ve stiller kullan
  let toastType = 'success';
  switch (type) {
    case 'new_order':
      toastType = 'success';
      break;
    case 'order_ready':
      toastType = 'success';
      break;
    case 'order_delivered':
      toastType = 'success';
      break;
    case 'order_served':
      toastType = 'success';
      break;
    case 'table_transfer':
      toastType = 'info';
      break;
    case 'payment_received':
      toastType = 'success';
      break;
    case 'waiter_call':
      toastType = 'warning';
      break;
  }

  // Sonner toast kullanarak bildirim göster - Gerçek uygulama içi bildirimler
  // @ts-ignore (Tip hatası oluşursa)
  toast[toastType](title, {
    description: body,
    duration: 5000,
    position: 'top-right',
    important: type === 'waiter_call' || type === 'new_order', // Önemli bildirimler daha önce gösterilir
  });
}

/**
 * Bildirim sesini çalan fonksiyon - basitleştirilmiş ve güçlendirilmiş
 * @param type Bildirim türü
 * @param volume Ses seviyesi (0-1 arasında)
 * @param broadcast Diğer sekmelere bildirim gönderme
 * @param tableNumber İlgili masa numarası (varsa)
 * @returns Promise
 */
export async function playNotificationSound(
  type: NotificationType, 
  volume: number = notificationVolume,
  broadcast: boolean = false,
  tableNumber?: number
): Promise<void> {
  // Aynı bildirim türü için son çalma zamanını kontrol et
  const now = Date.now();
  const lastTime = lastNotifications[type] || 0;
  
  // Aynı bildirim türü için minimum süre geçmediyse çalma
  if (now - lastTime < MIN_NOTIFICATION_INTERVAL) {
    console.log(`${type} bildirimi çok sık çalındı, atlanıyor`);
    return;
  }
  
  // Son çalma zamanını güncelle
  lastNotifications[type] = now;
  
  // Bildirim veritabanına ekle
  if (broadcast) {
    await addNotificationToDatabase(type, tableNumber);
  }
  
  // Ses dosyası yolunu al
  const soundPath = notificationSounds[type];
  console.log(`Ses dosyası çalınacak: ${soundPath}`);
  
  // Bildirim başlık ve içeriğini belirle
  const title = getBildirimBasligi(type);
  const body = tableNumber ? `Masa ${tableNumber}: ${getBildirimIcerigi(type)}` : getBildirimIcerigi(type);
  
  // Toast bildirimi göster
  toast.success(title, {
    description: body,
    duration: 3000
  });
  
  // Sistem bildirimi gönder (kilitli ekran ve arka plan için)
  // Bildirimleri devre dışı bıraktığımız için sadece logluyoruz
  console.log('Bildirim gösteriliyor (devre dışı):', title, body);
  
  /* try {
    // Local notification göndermek için pushNotificationSetup.ts içindeki fonksiyonu çağır
    const { showLocalNotification } = await import('../pushNotificationSetup');
    await showLocalNotification(
      title,
      body,
      Math.floor(Math.random() * 10000),
      { notificationType: type, tableNumber }
    );
  } catch (notifError) {
    console.error('Sistem bildirimi gönderilirken hata:', notifError);
  } */
  
  // Doğrudan ses çalma denemesi yapalım
  try {
    console.log(`Ses çalma deneniyor: ${type} - ${soundPath}`);
    
    // Yeni bir Audio nesnesi oluştur
    const audio = new Audio(soundPath);
    audio.volume = Math.min(1, Math.max(0, volume));
    
    // Ses çalma denemesi
    audio.play()
      .then(() => {
        console.log(`Ses başarıyla çalınıyor: ${type}`);
      })
      .catch(err => {
        console.log(`Ses çalınamadı, kullanıcı etkileşimi gerekiyor: ${err.message}`);
      });
    
    // Başarılı dön
    return Promise.resolve();
  } catch (audioError) {
    console.log('Ses çalma işlemi sırasında hata:', audioError);
    return Promise.resolve();
  }
}

/**
 * Tüm bildirim seslerini durdur - ANINDA DURDURMA SÜRÜMÜ
 * Bu işlev tüm ses çalma kanallarını ve tüm audio elementlerini anında temizler
 */
export function stopAllNotificationSounds(): void {
  console.log('KRİTİK: TÜM SES İŞLEMLERİ DURDURULUYOR...');
  
  try {
    // ADIM 1: TÜM SES ELEMENTLERINI ANINDA DURDUR
    // Tüm audio elementlerini bul ve durdur
    const allAudioElements = document.querySelectorAll('audio');
    console.log(`Bulunan audio element sayısı: ${allAudioElements.length}`);
    
    allAudioElements.forEach((audio, index) => {
      try {
        // Önce ses seviyesini sıfırla (anında sessiz olması için)
        audio.volume = 0;
        audio.muted = true;
        
        // Durdurup sıfırla
        audio.pause();
        audio.currentTime = 0;
        
        // Kaynak dosyasını temizle
        audio.src = '';
        audio.load();
        
        // Döngüyü kapat
        audio.loop = false;
        
        // Tüm event listener'ları kaldır
        const newAudio = audio.cloneNode(false);
        if (audio.parentNode) {
          audio.parentNode.replaceChild(newAudio, audio);
        }
      } catch (e) {}
    });
    
    // ADIM 2: AUDIO CONTEXT'LERİ KAPAT
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const dummyContext = new AudioContextClass();
        dummyContext.close();
      }
    } catch (e) {}
    
    // ADIM 3: AKTİF BİLDİRİM SESLERİNİ DURDUR
    activeNotificationSounds.forEach((audio, index) => {
      try {
        // Önce ses seviyesini sıfırla (anında sessiz olması için)
        audio.volume = 0;
        audio.muted = true;
        
        // Döngüyü kapat
        audio.loop = false;
        
        // Sesi durdur
        audio.pause();
        audio.currentTime = 0;
        
        // Ses nesnesini temizle
        audio.src = "";
        audio.load();
        
        // Tüm event listener'ları kaldır
        const newAudio = audio.cloneNode(false);
        if (audio.parentNode) {
          audio.parentNode.replaceChild(newAudio, audio);
        }
      } catch (e) {}
    });
    
    // ADIM 4: LİSTEYİ TEMİZLE
    activeNotificationSounds.length = 0;
    
    // ADIM 5: KONUŞMA SENTEZİNİ DURDUR
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
    
    // ADIM 6: AUDIO BUFFER'LARI SIFIRLA
    try {
      // Yeni bir AudioContext oluştur
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const context = new AudioContextClass();
        
        // Boş bir buffer oluştur ve çal (mevcut sesleri kesmek için)
        const buffer = context.createBuffer(1, 1, 22050);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start(0);
        
        // Hemen kapat
        source.disconnect();
        context.close();
      }
    } catch (e) {}
    
    console.log('TÜM BİLDİRİM SESLERİ TAMAMEN DURDURULDU');
  } catch (e) {
    console.error('Ses durdurma işlemi sırasında kritik hata:', e);
  }
}

/**
 * Bildirim veritabanına ekle
 * @param type Bildirim türü
 * @param tableNumber Masa numarası
 */
async function addNotificationToDatabase(
  type: NotificationType, 
  tableNumber?: number
): Promise<void> {
  try {
    // Restaurant_id değerini al
    const restaurantId = localStorage.getItem('current_restaurant_id');
    
    if (!restaurantId) {
      console.log('Restaurant ID bulunamadı, bildirim veritabanına eklenmiyor');
      return; // Restaurant ID yoksa işlemi durdur
    }
    
    // Bildirim başlık ve içeriğini belirle
    const title = getBildirimBasligi(type);
    const body = tableNumber ? `Masa ${tableNumber}: ${getBildirimIcerigi(type)}` : getBildirimIcerigi(type);
    
    // Supabase'i yükle
    const { supabase } = await import('../lib/supabase');
    
    // Mevcut bildirimleri kontrol et (aynı bildirimi tekrar eklememek için)
    const { data: existingNotifications, error: existingError } = await supabase
      .from('notifications')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('type', type)
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(1);
    
    // Sorgu hatası varsa (400 Bad Request) hata mesajını logla ve null ile devam et
    if (existingError) {
      console.error('Mevcut bildirimleri sorgularken hata:', existingError);
      // Hata olsa bile devam et, yeni bildirim eklenecek
    }
      
    // Son 3 saniye içinde aynı bildirim eklenmişse tekrar ekleme
    if (existingNotifications && existingNotifications.length > 0) {
      const lastNotification = existingNotifications[0];
      const lastTimestamp = new Date(lastNotification.created_at).getTime();
      const now = Date.now();
      
      if (now - lastTimestamp < 3000) { // 3 saniye
        console.log(`Aynı bildirim son 3 saniye içinde eklenmiş, tekrar eklenmeyecek: ${type}`);
        return;
      }
    }
    
    // Bildirim veritabanına ekle
    try {
      // Bildirim veritabanına ekle
      const insertPayload = {
        restaurant_id: restaurantId,
        type,
        title,
        body,
        table_number: tableNumber, // Supabase otomatik olarak undefined'ı null olarak işleyecek
        created_at: new Date().toISOString(),
        is_read: false,
        target_role: notificationRoleMap[type] ? notificationRoleMap[type].join(',') : 'all',
        data: { timestamp: Date.now() }
      };
      
      // TypeScript hatası nedeniyle bu kısmı kaldırdık
      // Supabase zaten undefined değeri null olarak işleyecek
      
      const { data: insertedData, error } = await supabase
        .from('notifications')
        .insert(insertPayload)
        .select();
      
      if (error) {
        console.error('Bildirim veritabanına eklenirken hata:', error);
      } else {
        console.log(`Bildirim veritabanına eklendi: ${type}`);
        
        // Eklenen bildirimin 3 dakika sonra silinmesi için zamanlayıcı oluştur
        if (insertedData && insertedData.length > 0) {
          const newNotificationId = insertedData[0].id;
          scheduleNotificationDeletion(newNotificationId);
          console.log(`${newNotificationId} ID'li bildirim 3 dakika sonra otomatik silinecek`);
        }
      }
    } catch (insertError) {
      console.error('Bildirim ekleme işlemi sırasında hata:', insertError);
    }
    
  } catch (dbError) {
    console.error('Bildirim veritabanı işlemi sırasında hata:', dbError);
  }
}