// notificationListener.ts
// Supabase bildirim dinleyicisi

import { playNotificationSound } from './audioNotifications';
import type { NotificationType } from './audioNotifications';

// Supabase bildirim dinleyicisi
let notificationSubscription: any = null;
let lastProcessedNotificationId: string | null = null;
let currentUserRole = 'admin';

// Bildirim dinleyicisini başlat
export async function setupNotificationListener() {
  try {
    const { supabase } = await import('../lib/supabase');
    const restaurantId = localStorage.getItem('current_restaurant_id');
    
    if (!restaurantId) {
      console.error('Restaurant ID bulunamadı, bildirim dinleyicisi başlatılamıyor');
      return;
    }
    
    // Önceki aboneliği temizle
    if (notificationSubscription) {
      notificationSubscription.unsubscribe();
    }
    
    console.log('Bildirim dinleyicisi başlatılıyor...');
    
    // Bildirimleri dinle
    notificationSubscription = supabase
      .channel('notifications-channel')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications',
          filter: `restaurant_id=eq.${restaurantId}`
        }, 
        (payload) => {
          try {
            const notification = payload.new;
            
            // Aynı bildirimi tekrar işleme
            if (lastProcessedNotificationId === notification.id) {
              console.log(`Tekrarlanan bildirim engellendi: ${notification.id}`);
              return;
            }
            
            console.log('Yeni bildirim alındı:', notification);
            lastProcessedNotificationId = notification.id;
            
            // Kullanıcı rolüne göre bildirim filtreleme
            const targetRoles = notification.target_role.split(',');
            
            // Admin rolü her zaman tüm bildirimleri alır
            if (currentUserRole !== 'admin' && !targetRoles.includes(currentUserRole)) {
              console.log(`Bildirim engellendi (rol uyumsuz): ${notification.type}, kullanıcı rolü: ${currentUserRole}`);
              return;
            }
            
            // Ses çal ve bildirim göster
            playNotificationSound(
              notification.type as NotificationType, 
              1.0, 
              false, 
              notification.table_number
            );
          } catch (error) {
            console.error('Bildirim işlenirken hata:', error);
          }
        }
      )
      .subscribe();
      
    console.log('Bildirim dinleyicisi başarıyla başlatıldı');
    
    // Eski bildirimleri temizle
    await cleanupOldNotifications();
    
    // Periyodik olarak eski bildirimleri temizle (her 5 dakikada bir)
    setInterval(cleanupOldNotifications, 5 * 60 * 1000);
  } catch (error) {
    console.error('Bildirim dinleyicisi başlatılırken hata:', error);
  }
}

// Kullanıcı rolünü ayarla
export function setNotificationUserRole(role: string): void {
  currentUserRole = role;
  console.log(`Bildirim dinleyicisi kullanıcı rolü ayarlandı: ${role}`);
}

// Eski bildirimleri temizle
async function cleanupOldNotifications() {
  try {
    const { supabase } = await import('../lib/supabase');
    const restaurantId = localStorage.getItem('current_restaurant_id');
    
    if (!restaurantId) {
      console.error('Restaurant ID bulunamadı, bildirimler temizlenemiyor');
      return;
    }
    
    // Bir dakikadan eski bildirimler ve gece 5'te tüm bildirimleri temizle
    const currentHour = new Date().getHours();
    let query = supabase.from('notifications')
      .delete()
      .eq('restaurant_id', restaurantId);
    
    // Saat 5 ise tüm bildirimleri temizle
    if (currentHour === 5) {
      console.log('Saat 5, tüm bildirimler temizleniyor...');
      // Filter koşulu ekleme (tüm bildirimleri sil)
    } else {
      // Normal durumda sadece 1 dakikadan eski bildirimleri temizle
      const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
      query = query.lt('created_at', oneMinuteAgo);
    }
    
    const { error, count } = await query;
    
    if (error) {
      console.error('Eski bildirimler temizlenirken hata:', error);
    } else if (count !== null) {
      console.log(`${count} adet eski bildirim temizlendi`);
    } else {
      console.log('Temizlenecek eski bildirim bulunamadı');
    }
  } catch (error) {
    console.error('Eski bildirimler temizlenirken hata:', error);
  }
}
