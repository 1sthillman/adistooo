import { useState, useEffect, type FC } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { playNotificationSound } from '../utils/audioNotifications';
import { Bell, X, Image as ImageIcon } from 'lucide-react';

// Bildirim tipi
export interface Notification {
  id: string;
  restaurant_id: string;
  title: string;
  body: string;
  message: string;
  type: string;
  sound: string;
  created_at: string;
  is_read: boolean;
  is_global: boolean;
  target_role: string;
  data?: {
    image_url?: string;
    action?: string;
  };
}

interface GlobalNotificationPopupProps {
  onClose?: () => void;
}

export const GlobalNotificationPopup: FC<GlobalNotificationPopupProps> = ({ onClose }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [visible, setVisible] = useState(false);
  const [currentNotificationIndex, setCurrentNotificationIndex] = useState(0);
  const { restaurant, user } = useAuthStore();

  // Bildirimleri yükle
  const loadNotifications = async () => {
    if (!restaurant?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .eq('is_read', false)
        .eq('is_global', true)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.error('Bildirimler yüklenirken hata:', error);
        return;
      }
      
      if (data && data.length > 0) {
        setNotifications(data);
        setVisible(true);
        
        // İlk bildirim için ses çal
        if (data[0] && data[0].sound) {
          try {
            // Ses dosyasını doğrudan çal
            const soundPath = `/audio/${data[0].sound}.mp3`;
            const audio = new Audio(soundPath);
            audio.volume = 1.0;
            audio.play().catch(err => {
              console.log('Bildirim sesi çalınamadı, kullanıcı etkileşimi gerekiyor:', err);
            });
          } catch (error) {
            console.log('Ses çalma hatası:', error);
          }
        }
      } else {
        setNotifications([]);
        setVisible(false);
      }
    } catch (err) {
      console.error('Bildirimler yüklenirken hata:', err);
    }
  };

  // Bildirimi okundu olarak işaretle
  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      
      if (error) {
        console.error('Bildirim okundu işaretlenirken hata:', error);
        return;
      }
      
      // Bildirimleri güncelle
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      // Eğer başka bildirim kalmadıysa popup'ı kapat
      if (notifications.length <= 1) {
        setVisible(false);
        if (onClose) onClose();
      } else {
        // Sonraki bildirime geç
        setCurrentNotificationIndex(prev => 
          prev >= notifications.length - 2 ? 0 : prev + 1
        );
      }
    } catch (err) {
      console.error('Bildirim okundu işaretlenirken hata:', err);
    }
  };

  // Bildirimleri dinle
  useEffect(() => {
    loadNotifications();
    
    // Realtime bildirim aboneliği
    const notificationChannel = supabase
      .channel('notifications_channel')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: restaurant?.id ? `restaurant_id=eq.${restaurant.id}` : undefined
        },
        (payload) => {
          console.log('Yeni bildirim:', payload);
          loadNotifications();
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(notificationChannel);
    };
  }, [restaurant?.id]);

  // Popup'ı kapat
  const handleClose = () => {
    setVisible(false);
    if (onClose) onClose();
  };

  // Sonraki bildirime geç
  const nextNotification = () => {
    if (notifications.length > 1) {
      // Bildirim değiştiğinde ses çal
      try {
        const nextIndex = currentNotificationIndex >= notifications.length - 1 ? 0 : currentNotificationIndex + 1;
        const nextNotification = notifications[nextIndex];
        if (nextNotification && nextNotification.sound) {
          const soundPath = `/audio/${nextNotification.sound}.mp3`;
          const audio = new Audio(soundPath);
          audio.volume = 1.0;
          audio.play().catch(err => {
            console.log('Bildirim sesi çalınamadı:', err);
          });
        }
      } catch (error) {
        console.log('Ses çalma hatası:', error);
      }
      
      setCurrentNotificationIndex(prev => 
        prev >= notifications.length - 1 ? 0 : prev + 1
      );
    }
  };

  // Bildirimi kapat
  const closeNotification = () => {
    if (notifications.length > 0 && currentNotificationIndex < notifications.length) {
      // Bildirim kapatılırken ses çal
      try {
        const notification = notifications[currentNotificationIndex];
        if (notification && notification.sound) {
          const soundPath = `/audio/${notification.sound}.mp3`;
          const audio = new Audio(soundPath);
          audio.volume = 1.0;
          audio.play().catch(err => {
            console.log('Bildirim sesi çalınamadı:', err);
          });
        }
      } catch (error) {
        console.log('Ses çalma hatası:', error);
      }
      
      markAsRead(notifications[currentNotificationIndex].id);
    }
  };

  const currentNotification = notifications[currentNotificationIndex];

  return (
    <AnimatePresence>
      {visible && currentNotification && (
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
                  <div className="h-8 w-8 bg-purple-600 rounded-full flex items-center justify-center mr-2">
                    <Bell className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">{currentNotification.title}</h3>
                    <p className="text-xs text-gray-400">
                      {new Date(currentNotification.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={closeNotification}
                  className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <X className="h-4 w-4 text-white" />
                </button>
              </div>
              
              <div className="mt-1.5 text-white">
                <p className="text-xs leading-tight">{currentNotification.body || currentNotification.message}</p>
              </div>
              
              {currentNotification.data?.image_url && (
                <div className="mt-3 rounded-lg overflow-hidden border border-white/10">
                  <img 
                    src={currentNotification.data.image_url} 
                    alt="Bildirim görseli" 
                    className="w-full h-auto max-h-24 object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      const fallback = document.createElement('div');
                      fallback.className = 'w-full h-32 bg-slate-700 flex items-center justify-center';
                      fallback.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
                      (e.target as HTMLImageElement).parentNode?.appendChild(fallback);
                    }}
                  />
                </div>
              )}
              
              <div className="mt-2 flex justify-between items-center flex-wrap gap-1">
                {notifications.length > 1 && (
                  <button 
                    onClick={nextNotification}
                    className="py-1.5 px-2 bg-white/10 hover:bg-white/20 rounded-md text-white text-xs transition-colors"
                  >
                    Sonraki ({currentNotificationIndex + 1}/{notifications.length})
                  </button>
                )}
                <button 
                  onClick={closeNotification}
                  className="py-1.5 px-3 bg-purple-600 hover:bg-purple-500 rounded-md text-white text-xs transition-colors ml-auto"
                >
                  Anladım
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalNotificationPopup;
