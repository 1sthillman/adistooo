/**
 * Ses dosyalarını önceden yükleyen yardımcı fonksiyon
 * Bu, kullanıcı etkileşimi olmadan ses çalma kısıtlamasını aşmaya yardımcı olur
 */

import type { NotificationType } from './audioNotifications';

/**
 * Ses dosyalarını önbelleğe alan fonksiyon
 * Kullanıcı etkileşimi sonrasında çağrılmalıdır (örn. bir butona tıklama)
 */
export async function preloadAudioFiles(): Promise<void> {
  console.log('Ses dosyaları önbelleğe alınıyor...');
  
  try {
    // Ses dosyalarını önbelleğe al ama çalma
    const audioTypes = [
      'new_order',
      'order_ready',
      'order_delivered',
      'order_served',
      'table_transfer',
      'payment_received',
      'waiter_call'
    ] as NotificationType[];
    
    // Her bir ses dosyasını önbelleğe al
    // Tam URL kullanarak ses dosyalarını yükle
    const audioPath = window.location.origin + '/audio';
    const audioFiles = audioTypes.map(type => {
      let path = '';
      switch(type) {
        case 'new_order': path = `${audioPath}/new_order.mp3`; break;
        case 'order_ready': path = `${audioPath}/order_ready.mp3`; break;
        case 'order_delivered': path = `${audioPath}/order_delivered.mp3`; break;
        case 'order_served': path = `${audioPath}/order_served.mp3`; break;
        case 'table_transfer': path = `${audioPath}/table_transfer.mp3`; break;
        case 'payment_received': path = `${audioPath}/payment_received.mp3`; break;
        case 'waiter_call': path = `${audioPath}/garson_cagri.mp3`; break;
      }
      
      // Sadece önbelleğe al, çalma
      if (path) {
        try {
          const audio = new Audio(path);
          audio.preload = 'auto';
          
          // Yükleme hatalarını yakala
          audio.onerror = (e) => {
            console.error(`Ses dosyası yüklenemedi: ${type}`, e);
          };
          
          // Yükleme başarılı
          audio.oncanplaythrough = () => {
            console.log(`Ses dosyası önbelleğe alındı: ${type}`);
          };
          
          // Yüklemeye zorla
          audio.load();
        } catch (audioError) {
          console.error(`Ses nesnesi oluşturma hatası: ${type}`, audioError);
        }
      }
    });
    
    console.log('Tüm ses dosyaları önbelleğe alındı');
  } catch (error) {
    console.error('Ses dosyaları önbelleğe alınırken hata:', error);
  }
}

/**
 * Kullanıcı etkileşimi ile ses dosyalarını yükler
 * Bu fonksiyon bir buton tıklaması veya başka bir kullanıcı etkileşimi sonrasında çağrılmalıdır
 */
export function initializeAudio(): void {
  // Kullanıcı etkileşimi gerektiğini belirten bir mesaj göster
  console.log('Ses dosyalarını yüklemek için bir kullanıcı etkileşimi gerekiyor');
  
  // Tüm belgeye bir kez tıklama olayı ekle
  const clickHandler = () => {
    // Ses dosyalarını yükle
    preloadAudioFiles();
    
    // Olay dinleyicisini kaldır
    document.removeEventListener('click', clickHandler);
    document.removeEventListener('touchstart', clickHandler);
    
    console.log('Ses sistemi başlatıldı');
  };
  
  // Tıklama ve dokunma olaylarını dinle
  document.addEventListener('click', clickHandler);
  document.addEventListener('touchstart', clickHandler);
}



