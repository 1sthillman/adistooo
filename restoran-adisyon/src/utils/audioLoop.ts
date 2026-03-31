// audioLoop.ts
// Sürekli çalan bildirim sesleri için yönetim sistemi

// Ses dosyalarının bulunduğu klasör
const AUDIO_PATH = typeof window !== 'undefined' ? 
  window.location.origin + '/audio'
  : '/audio';

// Alternatif ses dosyası yolları
const FALLBACK_PATHS = [
  '/audio', // Kök dizinden
  './audio', // Göreceli yol
  '../audio', // Bir üst dizinden
  '../../audio', // İki üst dizinden
  '/assets/audio', // Assets klasöründen
  './assets/audio', // Göreceli assets
  '../assets/audio', // Bir üst dizinden assets
];

// Global AudioContext tipi tanımla
declare global {
  interface Window {
    _audioContext?: AudioContext;
    _audioInitialized?: boolean;
  }
}

// Önceden yüklenmiş ses dosyaları
const preloadedAudios: Record<string, HTMLAudioElement> = {};

// Bildirim türleri
export type NotificationType = 
  | 'waiter_call'         // Garson çağırma bildirimi
  | 'table_transfer';     // Köz isteme bildirimi

// Ses dosyaları
const NOTIFICATION_SOUNDS: Record<NotificationType, string> = {
  'waiter_call': `${AUDIO_PATH}/waiter_call.mp3`,
  'table_transfer': `${AUDIO_PATH}/koz_isteme.mp3`,
};

/**
 * Ses dosyasının varlığını kontrol eden ve alternatif yolları deneyen yardımcı fonksiyon
 * @param type Bildirim türü
 * @returns Ses dosyasının URL'si
 */
// Ses dosyalarını önceden yükle ve AudioContext'i başlat
export function preloadAudioFiles(): void {
  try {
    if (typeof window === 'undefined') return;
    
    console.log('Ses dosyaları önyükleniyor...');
    
    // Global AudioContext nesnesi oluştur ve kullanıcı etkileşimi ile başlat
    if (!window._audioContext) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        window._audioContext = new AudioContextClass();
        
        // Eğer suspended durumundaysa, kullanıcı etkileşimi ile başlatmak için event dinleyicileri ekle
        if (window._audioContext.state === 'suspended') {
          const resumeAudioContext = () => {
            if (window._audioContext && window._audioContext.state === 'suspended') {
              window._audioContext.resume().then(() => {
                console.log('AudioContext başarıyla başlatıldı');
              }).catch(err => {
                console.error('AudioContext başlatılamadı:', err);
              });
            }
          };
          
          // Kullanıcı etkileşimi ile AudioContext'i başlat
          ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
            document.addEventListener(event, resumeAudioContext, { once: true });
          });
        }
      }
    }
    
    // Ses dosyalarını önceden yükle
    const preloadSounds = () => {
      // Waiter call sesini yükle
      const waiterCallAudio = new Audio();
      waiterCallAudio.src = `${window.location.origin}/audio/waiter_call.mp3`;
      waiterCallAudio.preload = 'auto';
      waiterCallAudio.load();
      preloadedAudios['waiter_call'] = waiterCallAudio;
      
      // Köz isteme sesini yükle
      const tableTransferAudio = new Audio();
      tableTransferAudio.src = `${window.location.origin}/audio/koz_isteme.mp3`;
      tableTransferAudio.preload = 'auto';
      tableTransferAudio.load();
      preloadedAudios['table_transfer'] = tableTransferAudio;
      
      console.log('Ses dosyaları başarıyla önyüklendi');
    };
    
    // Kullanıcı etkileşimi ile sesleri önyükle
    const userInteractionHandler = () => {
      preloadSounds();
      ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
        document.removeEventListener(event, userInteractionHandler);
      });
    };
    
    ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
      document.addEventListener(event, userInteractionHandler, { once: true });
    });
    
  } catch (error) {
    console.error('Ses dosyalarını önyükleme hatası:', error);
  }
}

function getSoundPath(type: NotificationType): string {
  try {
    // Önce varsayılan yolu dene
    const defaultPath = NOTIFICATION_SOUNDS[type];
    
    // Tarayıcıda çalışmıyorsak varsayılan yolu döndür
    if (typeof window === 'undefined') {
      return defaultPath;
    }
    
    // Ses dosyasının adını al
    const fileName = type === 'waiter_call' ? 'waiter_call.mp3' : 'koz_isteme.mp3';
    
    // Doğrudan URL yolu oluştur
    if (window.location && window.location.origin) {
      const originBasedPath = `${window.location.origin}/audio/${fileName}`;
      console.log(`Tam URL ses dosya yolu: ${originBasedPath}`);
      return originBasedPath;
    }
    
    // Tüm olası yolları oluştur
    const possiblePaths = [
      defaultPath,
      ...FALLBACK_PATHS.map(path => `${path}/${fileName}`)
    ];
    
    console.log(`${type} için olası ses dosyası yolları:`, possiblePaths);
    
    return defaultPath;
  } catch (error) {
    console.error('Ses dosya yolu belirlenirken hata:', error);
    return `${AUDIO_PATH}/${type === 'waiter_call' ? 'waiter_call.mp3' : 'koz_isteme.mp3'}`;
  }
}

// Aktif çalan sesler
const activeAudios: Map<string, HTMLAudioElement> = new Map();

// Aynı anda sadece bir garson çağrı sesi çalmasını sağlamak için
let isWaiterCallPlaying = false;

/**
 * Belirli bir masa için bildirim sesini döngüde çalmaya başlar
 * @param type Bildirim türü (waiter_call veya table_transfer)
 * @param tableNumber Masa numarası
 * @param volume Ses seviyesi (0-1 arası)
 */
export function startNotificationLoop(type: NotificationType, tableNumber: number, volume: number = 1.0): void {
  try {
    // Benzersiz bir ID oluştur
    const audioId = `${type}_${tableNumber}`;
    
    // Eğer garson çağrı sesi çalmak istiyorsa ve zaten bir tane çalıyorsa, yeni çağrı sesini başlatma
    if (type === 'waiter_call' && isWaiterCallPlaying) {
      console.log('Zaten bir garson çağrı sesi çalıyor, yeni ses başlatılmayacak');
      return;
    }
    
    // Önce varsa eski ses döngüsünü temizle
    if (activeAudios.has(audioId)) {
      console.log(`${audioId} için önceki ses döngüsü temizleniyor`);
      stopNotificationLoop(type, tableNumber);
      
      // Ses durduktan sonra biraz bekle
      setTimeout(() => {
        _startAudioLoop(type, tableNumber, audioId, volume);
      }, 300);
      return;
    }
    
    // Kullanıcı etkileşimi kontrolü
    if (!window._audioInitialized) {
      console.log('Audio henüz başlatılmadı, kullanıcı etkileşimi gerekiyor');
      
      // Kullanıcı etkileşimi ile ses sistemini başlat
      const initializeAudio = () => {
        window._audioInitialized = true;
        
        // AudioContext'i başlat
        if (window._audioContext && window._audioContext.state === 'suspended') {
          window._audioContext.resume().catch(err => {
            console.error('AudioContext başlatılamadı:', err);
          });
        }
        
        // Ses dosyalarını önyükle
        if (typeof preloadAudioFiles === 'function') {
          preloadAudioFiles();
        }
        
        // Ses çalmayı başlat
        _startAudioLoop(type, tableNumber, audioId, volume);
        
        // Event listener'ları kaldır
        ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
          document.removeEventListener(event, initializeAudio);
        });
      };
      
      // Kullanıcı etkileşimi ile ses sistemini başlat
      ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
        document.addEventListener(event, initializeAudio, { once: true });
      });
      
      return;
    }
    
    // Doğrudan başlat
    _startAudioLoop(type, tableNumber, audioId, volume);
    
  } catch (error) {
    console.error(`Ses döngüsü başlatılırken hata:`, error);
  }
}

// Ses döngüsü başlatma yardımcı fonksiyonu - Kullanıcı etkileşimi ile çalışacak şekilde geliştirildi
function _startAudioLoop(type: NotificationType, tableNumber: number, audioId: string, volume: number): void {
  console.log(`${audioId} için ses döngüsü başlatılıyor (Ses türü: ${type})`);
  
  // Zaten aktif bir ses varsa temizle
  if (activeAudios.has(audioId)) {
    const existingAudio = activeAudios.get(audioId);
    if (existingAudio) {
      existingAudio.loop = false;
      existingAudio.pause();
      existingAudio.src = '';
      existingAudio.load();
    }
    activeAudios.delete(audioId);
  }
  
  // AudioContext'i başlat (eğer varsa ve suspended durumundaysa)
  if (window._audioContext && window._audioContext.state === 'suspended') {
    try {
      window._audioContext.resume().catch(err => {
        console.warn('AudioContext başlatılamadı:', err);
      });
    } catch (e) {
      console.warn('AudioContext başlatma hatası:', e);
    }
  }
  
  // Önceden yüklenmiş ses dosyasını kullan (varsa)
  let audio: HTMLAudioElement;
  
  if (preloadedAudios[type]) {
    // Önceden yüklenmiş ses dosyasını klonla
    audio = preloadedAudios[type].cloneNode(true) as HTMLAudioElement;
    console.log(`${audioId} için önceden yüklenmiş ses dosyası kullanılıyor`);
  } else {
    // Ses dosyası yolu
    const soundPath = type === 'waiter_call' ? 
      `${window.location.origin}/audio/waiter_call.mp3` : 
      `${window.location.origin}/audio/koz_isteme.mp3`;
    
    console.log(`${audioId} için yeni ses dosyası oluşturuluyor: ${soundPath}`);
    
    // Yeni bir Audio nesnesi oluştur
    audio = new Audio();
    audio.src = soundPath;
  }
  
  // Hata durumunda - sadece loglama yap, alternatif ses deneme
  audio.addEventListener('error', (e) => {
    console.error(`${audioId} için ses yükleme hatası:`, e);
    // Hata durumunda aktif listeden çıkar
    activeAudios.delete(audioId);
    
    // Hata durumunda sadece loglama yap, alternatif ses deneme
    console.log(`${audioId} için ses yüklenemedi, lütfen ses dosyalarını kontrol edin`);
  });
  
  // Kullanıcı etkileşimi ile sesi çal
  const playAudioWithUserInteraction = () => {
    try {
      // Ses çalma işlemi bir Promise döndürür
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => console.log(`${audioId} için ses döngüsü başladı`))
          .catch(err => {
            console.error(`${audioId} için ses çalma hatası:`, err);
            
            // Kullanıcı etkileşimi ile tekrar deneme
            const userInteractionHandler = () => {
              audio.play().catch(e => console.error('Tekrar çalma hatası:', e));
              ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
                document.removeEventListener(event, userInteractionHandler);
              });
            };
            
            ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
              document.addEventListener(event, userInteractionHandler, { once: true });
            });
            
            // Hata durumunda aktif listeden çıkar
            activeAudios.delete(audioId);
          });
      }
    } catch (playError) {
      console.error(`${audioId} için ses çalma hatası:`, playError);
      // Hata durumunda aktif listeden çıkar
      activeAudios.delete(audioId);
    }
  };
  
  // Ses ayarları
  audio.volume = Math.min(1, Math.max(0, volume));
  audio.loop = true; // Sürekli çalması için döngü modunu etkinleştir
  
  // Aktif sesler listesine ekle
  activeAudios.set(audioId, audio);
  
  // Eğer garson çağrı sesi ise, flag'i güncelle
  if (type === 'waiter_call') {
    isWaiterCallPlaying = true;
    console.log('Garson çağrı sesi başlatıldı, flag güncellendi: isWaiterCallPlaying = true');
  }
  
  // Ses dosyasını yükle
  audio.load();
  
  // Ses yüklendiğinde çalmaya başla
  audio.addEventListener('canplaythrough', () => {
    // Eğer kullanıcı etkileşimi varsa hemen çal
    if (window._audioInitialized) {
      playAudioWithUserInteraction();
    } else {
      // Kullanıcı etkileşimi ile çal
      const userInteractionHandler = () => {
        window._audioInitialized = true;
        playAudioWithUserInteraction();
        ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
          document.removeEventListener(event, userInteractionHandler);
        });
      };
      
      ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
        document.addEventListener(event, userInteractionHandler, { once: true });
      });
    }
  });
}

/**
 * Belirli bir masa için çalan bildirim sesini durdurur - ANINDA DURDURMA SÜRÜMÜ
 * @param type Bildirim türü
 * @param tableNumber Masa numarası
 */
export function stopNotificationLoop(type: NotificationType, tableNumber: number): void {
  try {
    // Benzersiz ID
    const audioId = `${type}_${tableNumber}`;
    
    console.log(`${audioId} için ses döngüsü durdurma isteği alındı`);
    
    // ADIM 1: TÜM SES ELEMENTLERINI ANINDA DURDUR
    // Tüm audio elementlerini bul ve durdur
    document.querySelectorAll('audio').forEach(audio => {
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
    
    // ADIM 3: BU ID İÇİN ÇALAN SESİ DURDUR
    const audio = activeAudios.get(audioId);
    if (audio) {
      console.log(`${audioId} için ses döngüsü durduruluyor`);
      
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
      } catch (pauseError) {
        console.error(`${audioId} için ses durdurma hatası:`, pauseError);
      }
      
      // Aktif sesler listesinden çıkar
      activeAudios.delete(audioId);
      
      // Eğer garson çağrı sesi ise, flag'i güncelle
      if (type === 'waiter_call') {
        isWaiterCallPlaying = false;
        console.log('Garson çağrı sesi durduruldu, flag güncellendi: isWaiterCallPlaying = false');
      }
    } else {
      console.log(`${audioId} için çalan ses bulunamadı`);
    }
    
    // ADIM 4: KONUŞMA SENTEZİNİ DURDUR
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
    
    console.log(`${audioId} için ses döngüsü tamamen durduruldu, aktif sesler: ${activeAudios.size}`);
    
  } catch (error) {
    console.error(`Ses döngüsü durdurulurken hata:`, error);
  }
}

/**
 * Tüm çalan bildirim seslerini durdurur - GELİŞMİŞ SÜRÜM
 * Tüm ses kanallarını kapatır, ses API'lerini sıfırlar
 */
export function stopAllNotificationLoops(): void {
  try {
    console.log(`KRİTİK: TÜM SES DÖNGÜLERİ DURDURULUYOR, aktif ses sayısı: ${activeAudios.size}`);
    
    // 1. Tüm ses elementlerini kaldır - en kapsamlı yöntem
    try {
      const allAudioElements = document.querySelectorAll('audio');
      console.log(`Döngü durdurma - bulunan audio element sayısı: ${allAudioElements.length}`);
      
      allAudioElements.forEach((audio, index) => {
        try {
          // Ses özelliklerini önce değiştir - kademeli yaklaşım
          if (audio) {
            try { audio.volume = 0; } catch (e) {}
            try { audio.muted = true; } catch (e) {}
            try { audio.loop = false; } catch (e) {}
            try { audio.autoplay = false; } catch (e) {}
            
            // Sesi durdur
            try { audio.pause(); } catch (e) {}
            try { audio.currentTime = 0; } catch (e) {}
            
            // Src özelliğini temizle
            try { audio.src = ''; } catch (e) {}
            try { audio.removeAttribute('src'); } catch (e) {}
            try { audio.load(); } catch (e) {}
            
            // DOM'dan kaldır
            if (audio.parentNode) {
              try {
                audio.parentNode.removeChild(audio);
                console.log(`Audio element ${index} DOM'dan kaldırıldı (döngü durdurma)`);
              } catch (e) {
                console.log(`Audio element ${index} DOM'dan kaldırılamadı (döngü durdurma)`, e);
              }
            }
          }
        } catch (audioError) {
          console.log(`Audio element ${index} temizlenemedi:`, audioError);
        }
      });
    } catch (e) {
      console.error('Audio elementleri temizlenirken hata:', e);
    }
    
    // 2. Aktif ses nesnelerini temizle
    try {
      activeAudios.forEach((audio, audioId) => {
        try {
          // Ses özellikleri - kademeli durdurma
          if (audio) {
            try { audio.volume = 0; } catch (e) {}
            try { audio.muted = true; } catch (e) {}
            try { audio.loop = false; } catch (e) {}
            try { audio.autoplay = false; } catch (e) {}
            
            // Sesi durdur
            try { audio.pause(); } catch (e) {}
            try { audio.currentTime = 0; } catch (e) {}
            
            // Src temizle
            try { audio.src = ''; } catch (e) {}
            try { audio.removeAttribute('src'); } catch (e) {}
            try { audio.load(); } catch (e) {}
            
            console.log(`${audioId} için ses döngüsü güvenli bir şekilde durduruldu`);
          }
        } catch (pauseError) {
          console.error(`${audioId} için ses durdurma hatası:`, pauseError);
        }
      });
    } catch (e) {
      console.error('Aktif ses nesneleri temizlenirken hata:', e);
    }
    
    // 3. Web Audio API'yi durdur
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        try {
          // Yeni bir dummy kontekst oluştur ve kapat
          const dummyContext = new AudioContextClass();
          dummyContext.close();
        } catch (e) {
          console.error('Web Audio konteksti kapatılamadı:', e);
        }
      }
    } catch (e) {
      console.error('Web Audio API erişim hatası:', e);
    }
    
    // 4. AUDIO API BLOKAJ SİSTEMİ KALDIRILDI
    // Bildirim seslerinin düzgün çalışması için audio constructor'ını değiştirmekten vazgeçiyoruz
    // Zaten diğer ses durdurma yöntemleri yeterli koruma sağlıyor
    
    // 5. Garson çağrı sesi flag'ini sıfırla
    isWaiterCallPlaying = false;
    console.log('Tüm sesler durduruldu, garson çağrı flag sıfırlandı: isWaiterCallPlaying = false');
    
    // 6. Listeyi temizle
    activeAudios.clear();
    console.log('TÜM SES DÖNGÜLERİ TAMAMEN DURDURULDU, aktif ses sayısı: 0');
    
  } catch (error) {
    console.error(`Tüm ses döngüleri durdurulurken kritik hata:`, error);
  }
}

/**
 * Belirli bir masa için bildirim sesi çalıyor mu kontrol eder
 * @param type Bildirim türü
 * @param tableNumber Masa numarası
 * @returns Ses çalıyorsa true, aksi halde false
 */
export function isNotificationLoopActive(type: NotificationType, tableNumber: number): boolean {
  const audioId = `${type}_${tableNumber}`;
  return activeAudios.has(audioId);
}

/**
 * Aktif çalan bildirim seslerinin sayısını döndürür
 * @returns Aktif çalan ses sayısı
 */
export function getActiveNotificationCount(): number {
  return activeAudios.size;
}
