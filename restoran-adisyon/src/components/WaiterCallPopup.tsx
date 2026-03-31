import { useState, useEffect, useRef } from 'react';
import type { FC } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { playNotificationSound, stopAllNotificationSounds } from '../utils/audioNotifications';
import { startNotificationLoop, stopNotificationLoop, stopAllNotificationLoops, preloadAudioFiles } from '../utils/audioLoop';
import { Bell, Check } from 'lucide-react';

  // Acil ses durdurma fonksiyonu - ANINDA DURDURMA SÜRÜMÜ (GELİŞTİRİLMİŞ)
const emergencyStopAllAudio = () => {
  console.log('🔊 ANINDA SES DURDURMA BAŞLATILIYOR!');
  
  try {
    // ADIM 0: ÖNCE AUDIO CONTEXT'İ DURDUR
    if (window._audioContext) {
      try {
        window._audioContext.close().catch(() => {});
        // Audio context'i sıfırla
        window._audioContext = undefined;
      } catch (e) {}
    }
    
    // ADIM 1: TÜM SES ELEMENTLERINI ANINDA DURDUR VE SİL
    // Tüm audio elementlerini bul ve durdur
    const allAudios = document.querySelectorAll('audio');
    console.log(`Bulunan ses elementi sayısı: ${allAudios.length}`);
    
    allAudios.forEach((audio, idx) => {
      try {
        // Önce ses seviyesini sıfırla (anında sessiz olması için)
        audio.volume = 0;
        audio.muted = true;
        
        // Durdurup sıfırla
        audio.pause();
        audio.currentTime = 0;
        
        // Kaynak dosyasını temizle
        audio.src = '';
        audio.removeAttribute('src');
        audio.load();
        
        // Döngüyü kapat
        audio.loop = false;
        audio.autoplay = false;
        
        // Tüm event listener'ları kaldır
        const newAudio = audio.cloneNode(false) as HTMLAudioElement;
        if (audio.parentNode) {
          audio.parentNode.replaceChild(newAudio, audio);
          console.log(`Audio element #${idx} yenilendi`);
        }
        
        // Doğrudan DOM'dan kaldır
        if (audio.parentNode) {
          try {
            audio.parentNode.removeChild(audio);
          } catch (e) {}
        }
      } catch (e) {}
    });
    
    // ADIM 2: TÜM BİLDİRİM SESLERİNİ DURDUR
    stopAllNotificationLoops();
    stopAllNotificationSounds();
    
    // ADIM 3: AUDIO CONTEXT'LERİ KAPAT
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const dummyContext = new AudioContextClass();
        dummyContext.close().catch(() => {});
      }
    } catch (e) {}
    
    // ADIM 4: KONUŞMA SENTEZİNİ DURDUR
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    
    // ADIM 5: AUDIO BUFFER'LARI SIFIRLA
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
        context.close().catch(() => {});
      }
    } catch (e) {}
    
    // ADIM 6: Sayfadaki diğer medya elementlerini durdur
    const mediaElements = document.querySelectorAll('video, embed, object, iframe');
    mediaElements.forEach(media => {
      try {
        if ('pause' in media) (media as any).pause();
        if ('volume' in media) (media as any).volume = 0;
        if ('muted' in media) (media as any).muted = true;
        
        // iframe içindeki sesleri durdurmaya çalış
        if (media instanceof HTMLIFrameElement) {
          try {
            const iframeDoc = media.contentDocument || media.contentWindow?.document;
            if (iframeDoc) {
              const iframeAudios = iframeDoc.querySelectorAll('audio, video');
              iframeAudios.forEach(audio => {
                try {
                  (audio as any).pause();
                  (audio as any).volume = 0;
                  (audio as any).muted = true;
                } catch (e) {}
              });
            }
          } catch (e) {}
        }
      } catch (e) {}
    });
    
    // ADIM 7: Tüm ses dosyalarını sıfırla
    try {
      // Global değişkenleri sıfırla
      window._audioInitialized = false;
      
      // Tüm ses bağlantılarını kapat
      if (typeof window.Audio === 'function') {
        // Audio constructor'ını geçici olarak değiştir
        const originalAudio = window.Audio;
        window.Audio = function() {
          const audio = new originalAudio();
          audio.muted = true;
          audio.volume = 0;
          return audio;
        } as any;
        
        // 100ms sonra eski haline getir
        setTimeout(() => {
          window.Audio = originalAudio;
        }, 100);
      }
    } catch (e) {}
    
    console.log('🔊 ANINDA SES DURDURMA TAMAMLANDI!');
  } catch (e) {
    console.error('Ses durdurma işlemi sırasında hata:', e);
  }
};

// Tekrarlanan bildirimleri önlemek için
let lastCallTime = 0;

// Çağrı Tipi
export interface Call {
  id: string;
  restaurant_id: string;
  table_id: string;
  table_number: number;
  table_name: string;
  call_type: 'waiter' | 'coal';
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
}

interface WaiterCallPopupProps {
  onClose?: () => void;
}

export const WaiterCallPopup: FC<WaiterCallPopupProps> = ({ onClose }) => {
  const [calls, setCalls] = useState<Call[]>([]);
  const [visible, setVisible] = useState(false);
  const { restaurant } = useAuthStore();

  // Çağrıları yükle
  const loadCalls = async () => {
    if (!restaurant?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('waiter_calls')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Garson çağrıları yüklenirken hata:', error);
        return;
      }
      
      if (data && data.length > 0) {
        setCalls(data);
        setVisible(true);
        
        // Son gelen çağrı için bildirim sesi çal
        const lastCall = data[0];
        if (lastCall) {
          // Son çağrıdan belli bir süre geçtiyse
          const now = Date.now();
          if (now - lastCallTime > 2000) { // En az 2 saniye geçtiyse
            // Çağrı tipine göre doğru ses türünü belirle
            const soundType = lastCall.call_type === 'waiter' ? 'waiter_call' : 'table_transfer';
            console.log(`Mevcut çağrı için ses türü: ${soundType}, çağrı tipi: ${lastCall.call_type}`);
            
            // Önce normal bildirim sesi çal
            playNotificationSound(soundType, 1.0, true, lastCall.table_number);
            
            // Sonra sürekli çalan döngü başlat
            startNotificationLoop(soundType, lastCall.table_number, 0.7);
            
            // Son çağrı zamanını güncelle
            lastCallTime = now;
          } else {
            console.log('Son çağrıdan çok kısa süre geçti, bildirim sesi çalınmıyor');
          }
        }
      } else {
        setCalls([]);
      }
    } catch (err) {
      console.error('Çağrılar yüklenirken hata:', err);
    }
  };

  // Çağrıyı tamamla (Garson geliyorum) - GELİŞTİRİLMİŞ ANINDA SES DURDURMA VE SAYFA YENİLEME
  const handleCompleteCall = async (callId: string) => {
    try {
      // ADIM 1: Çağrı bulunmazsa işlemi sonlandır
      const call = calls.find(c => c.id === callId);
      if (!call) {
        console.error('Tamamlanacak çağrı bulunamadı:', callId);
        return;
      }
      
      // ADIM 2: ANINDA TÜM SESLERİ DURDUR (en kritik adım)
      // Önce tüm ses döngülerini durdur
      stopAllNotificationLoops();
      stopAllNotificationSounds();
      emergencyStopAllAudio();
      
      // ADIM 3: Veritabanından çağrıyı sil
      await supabase
        .from('waiter_calls')
        .delete()
        .eq('id', callId)
        .then(({ error }) => {
          if (error) {
            console.error('Çağrı silinirken hata:', error);
          } else {
            console.log('Çağrı başarıyla silindi, ID:', callId);
          }
        });
      
      // ADIM 4: Yerel durum güncellemesi - sadece tıklanan çağrıyı kaldır
      setCalls(prevCalls => {
        const updatedCalls = prevCalls.filter(c => c.id !== callId);
        
        // Eğer tüm çağrılar gittiyse popup'ı kapat
        if (updatedCalls.length === 0) {
          setVisible(false);
          if (onClose) onClose();
        } else {
          // Hala başka çağrılar varsa popup'ı görünür tut
          setVisible(true);
        }
        
        return updatedCalls;
      });
      
    } catch (err) {
      console.error('Çağrı tamamlanırken hata:', err);
      // Hata olsa bile sesleri durdur
      stopAllNotificationLoops();
      stopAllNotificationSounds();
      emergencyStopAllAudio();
    }
  };

  // Kullanıcı etkileşimi ile ses sistemini başlat
  useEffect(() => {
    // AudioContext'i başlatmak için kullanıcı etkileşimi gerekiyor
    const initializeAudio = () => {
      // AudioContext'i başlat
      if (window._audioContext && window._audioContext.state === 'suspended') {
        window._audioContext.resume().then(() => {
          console.log('AudioContext başarıyla başlatıldı (kullanıcı etkileşimi ile)');
          window._audioInitialized = true;
        }).catch(err => {
          console.error('AudioContext başlatılamadı:', err);
        });
      }
      
      // Ses dosyalarını önyükle
      if (typeof preloadAudioFiles === 'function') {
        preloadAudioFiles();
      }
      
      // Event listener'ları kaldır
      ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
        document.removeEventListener(event, initializeAudio);
      });
    };
    
    // Kullanıcı etkileşimi ile ses sistemini başlat
    ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
      document.addEventListener(event, initializeAudio, { once: true });
    });
    
    return () => {
      ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(event => {
        document.removeEventListener(event, initializeAudio);
      });
    };
  }, []);

  useEffect(() => {
    // İlk yükleme
    loadCalls();
    
    // Realtime abonelik
    if (restaurant?.id) {
      console.log('Gerçek zamanlı dinleyici başlatılıyor... Restaurant ID:', restaurant.id);

      // Her zamanki dinleme kanalı
      const regularChannelName = `waiter-calls-channel-${Date.now()}`;
      const callsSubscription = supabase
        .channel(regularChannelName)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'waiter_calls',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Gerçek zamanlı bildirim alındı:', payload);
          
          // Yeni çağrı geldiğinde
          if (payload.eventType === 'INSERT') {
            const newCall = payload.new as Call;
            
            // Önce mevcut çağrıları yeniden yükle (senkronizasyon için)
            loadCalls();
            
            // Ses çal - ancak son çağrıdan belli bir süre geçtiyse
            const now = Date.now();
            if (now - lastCallTime > 2000) { // En az 2 saniye geçtiyse
              // Çağrı tipine göre doğru ses türünü belirle
              const soundType = newCall.call_type === 'waiter' ? 'waiter_call' : 'table_transfer';
              console.log(`Yeni çağrı için ses türü: ${soundType}, çağrı tipi: ${newCall.call_type}`);
              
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
              
              // Önce tüm ses döngülerini durdur
              stopAllNotificationLoops();
              stopAllNotificationSounds();
              
              // Bir milisaniye bekleyip öyle çalmaya başla
              setTimeout(() => {
                // Önce normal bildirim sesi çal
                playNotificationSound(soundType, 1.0, true, newCall.table_number);
                
                // Sonra sürekli çalan döngü başlat
                startNotificationLoop(soundType, newCall.table_number, 0.7);
                
                // Son çağrı zamanını güncelle
                lastCallTime = Date.now();
              }, 50);
            } else {
              console.log('Son çağrıdan çok kısa süre geçti, bildirim sesi çalınmıyor');
            }
            
            // Popup'ı görünür yap
            setVisible(true);
          }
          
          // Çağrı güncellendiğinde (status değişirse)
          else if (payload.eventType === 'UPDATE') {
            const updatedCall = payload.new as Call;
            
            // Status "pending" değilse listeden çıkar
            if (updatedCall.status !== 'pending') {
              // Ses döngüsünü durdur
              const soundType = updatedCall.call_type === 'waiter' ? 'waiter_call' : 'table_transfer';
              stopNotificationLoop(soundType, updatedCall.table_number);
              stopAllNotificationSounds();
              
              // Listeyi güncelle
              setCalls(prevCalls => {
                const remaining = prevCalls.filter(call => call.id !== updatedCall.id);
                if (remaining.length === 0) {
                  setTimeout(() => setVisible(false), 100);
                }
                return remaining;
              });
            } else {
              // Status hala "pending" ise güncelle
              setCalls(prevCalls => prevCalls.map(call => 
                call.id === updatedCall.id ? updatedCall : call
              ));
            }
          }
          
          // Çağrı silindiğinde
          else if (payload.eventType === 'DELETE') {
            const deletedCall = payload.old as Call;
            
            // İlgili ses döngüsünü durdur
            if (deletedCall) {
              const soundType = deletedCall.call_type === 'waiter' ? 'waiter_call' : 'table_transfer';
              
              // Ses durdurma işlemleri
              document.querySelectorAll('audio').forEach(audio => {
                try {
                  // Önce ses düğmesini tamamen kıs
                  audio.volume = 0;
                  audio.muted = true;
                  
                  // Ses dosyasını durdur ve sıfırla
                  audio.pause();
                  audio.currentTime = 0;
                  audio.loop = false;
                  
                  // Ses kaynağını temizle
                  audio.src = '';
                  audio.removeAttribute('src');
                  audio.load();
                } catch (e) {}
              });
              
              // Normal durdurma fonksiyonlarını da çağır
              stopNotificationLoop(soundType, deletedCall.table_number);
              stopAllNotificationLoops(); 
              stopAllNotificationSounds(); 
            }
            
            // Son çağrı da giderse popup'ı kapat
            setCalls(prevCalls => {
              const remaining = prevCalls.filter(call => call.id !== deletedCall.id);
              if (remaining.length === 0) {
                setTimeout(() => setVisible(false), 100);
              }
              return remaining;
            });
          }
        })
        .subscribe((status) => {
          console.log(`Supabase dinleyici durumu: ${status}`);
        });
      
      // İkinci bir dinleyici kanalı - özellikle INSERT olayları için
      const insertChannelName = `waiter-calls-insert-${Date.now()}`;
      const insertSubscription = supabase
        .channel(insertChannelName)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'waiter_calls',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, () => {
          // Doğrudan loadCalls() çağrısı yap - herhangi bir INSERT olayında
          loadCalls();
        })
        .subscribe();
      
      // Cleanup
      return () => {
        // Supabase kanallarını temizle
        supabase.removeChannel(callsSubscription);
        supabase.removeChannel(insertSubscription);
        
        // Güvenlik için tüm ses döngülerini durdur
        console.log('WaiterCallPopup unmount oldu, tüm ses döngüleri durduruluyor');
        stopAllNotificationLoops();
        stopAllNotificationSounds();
        
        // DOM'da kalmış tüm audio elemanlarını temizle
        document.querySelectorAll('audio').forEach(audio => {
          try {
            audio.pause();
            audio.src = '';
            audio.load();
            if (audio.parentNode) {
              audio.parentNode.removeChild(audio);
            }
          } catch (e) {}
        });
      };
    }
  }, [restaurant?.id]);

  // Popup görünür değilse hiçbir şey render etme
  if (!visible) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-16 left-0 right-0 z-[9999] w-[95%] max-w-xs mx-auto"
        >
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-xl shadow-xl overflow-hidden">
            <div className="p-2.5">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center">
                  <div className="h-8 w-8 bg-red-600 rounded-full flex items-center justify-center mr-2">
                    <Bell className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">Garson Çağrıları</h3>
                    <p className="text-xs text-gray-400">
                      {calls.length} aktif çağrı
                    </p>
                  </div>
                </div>
                <span className="bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                  {calls.length}
                </span>
              </div>
            
              <div className="space-y-2 max-h-48 overflow-auto px-1">
                {calls.map(call => (
                  <div 
                    key={call.id}
                    className="bg-gradient-to-r from-slate-700/70 to-slate-800/70 border border-white/5 rounded-lg p-2 mb-2"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-white text-sm">
                          Masa {call.table_number} - {call.table_name}
                        </div>
                        <div className="text-xs text-slate-300">
                          {call.call_type === 'waiter' ? 'Garson Çağrısı' : 'Köz İsteği'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {new Date(call.created_at).toLocaleTimeString()}
                        </div>
                      </div>
                      
                      <button
                        onClick={(e) => {
                          // Olayı önle
                          e.preventDefault();
                          e.stopPropagation();
                          
                          // Tıklama olayını işleme alındığını göster
                          const button = e.currentTarget as HTMLButtonElement;
                          button.disabled = true;
                          button.classList.add('opacity-50');
                          button.innerText = 'İşleniyor...';
                          
                          // ADIM 1: Bu çağrının görünümünü hemen gizle
                          const callElement = e.currentTarget.closest('div.bg-gradient-to-r');
                          if (callElement) {
                            (callElement as HTMLElement).style.display = 'none';
                          }
                          
                          // NOT: Popup'ı gizlemiyoruz, diğer çağrılar kalmalı
                          
                          // ADIM 2: Sayfayı yenile (kullanıcının istediği gibi)
                          setTimeout(() => {
                            window.location.reload();
                          }, 500); // Yarım saniye bekleyip sayfayı yenile
                          
                          // ADIM 3: Tüm sesleri durdur (çoklu yöntem)
                          try {
                            // 1. Tüm ses elementlerini durdur ve sil
                            document.querySelectorAll('audio').forEach(audio => {
                              try {
                                audio.pause();
                                audio.volume = 0;
                                audio.muted = true;
                                audio.currentTime = 0;
                                audio.src = '';
                                audio.remove();
                              } catch (e) {}
                            });
                            
                            // 2. AudioContext'i kapat
                            if (window._audioContext) {
                              try {
                                window._audioContext.close();
                                window._audioContext = undefined;
                              } catch (e) {}
                            }
                            
                            // 3. Tüm bildirim seslerini durdur
                            stopAllNotificationLoops();
                            stopAllNotificationSounds();
                            emergencyStopAllAudio();
                            
                            // 4. Sayfadaki tüm medya elementlerini durdur
                            document.querySelectorAll('video, audio, iframe, embed').forEach(media => {
                              try {
                                (media as any).pause?.();
                                (media as any).muted = true;
                                (media as any).volume = 0;
                                (media as any).remove?.();
                              } catch (e) {}
                            });
                          } catch (e) {}
                          
                          // ADIM 4: Çağrıyı tamamla (veritabanından sil)
                          handleCompleteCall(call.id);
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white rounded-lg px-2 py-1.5 text-xs flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-green-700"
                      >
                        <Check size={14} />
                        <span>Geliyorum</span>
                      </button>
                    </div>
                  </div>
                ))}
                
                {/* Kapat butonu kaldırıldı */}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WaiterCallPopup;