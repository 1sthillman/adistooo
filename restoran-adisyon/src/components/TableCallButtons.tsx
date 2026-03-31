import React, { useState } from 'react';
import { startNotificationLoop, stopNotificationLoop, stopAllNotificationLoops, type NotificationType } from '../utils/audioLoop';
import { Bell, Coffee } from 'lucide-react';
import { playNotificationSound, stopAllNotificationSounds } from '../utils/audioNotifications';

interface TableCallButtonsProps {
  tableNumber: number;
}

const TableCallButtons: React.FC<TableCallButtonsProps> = ({ tableNumber }) => {
  const [waiterCallActive, setWaiterCallActive] = useState(false);
  const [kozIstemeActive, setKozIstemeActive] = useState(false);

  const handleWaiterCall = async () => {
    // Ses durdurma fonksiyonu - ENGELLEMESİZ SÜRÜM
    const stopAllAudioPlayback = () => {
      console.log('🔊 SES DURDURMA BAŞLATILIYOR!');
      
      try {
        // 1. Tüm bildirim sesleri ve döngülerini durdur
        stopAllNotificationLoops();
        stopAllNotificationSounds();
        
        // 2. Bütün audio elementlerini bul ve durdur
        const allAudios = document.querySelectorAll('audio');
        console.log(`Bulunan ses elementi sayısı: ${allAudios.length}`);
        
        // Tüm audio elementlerini döngüyle durdur
        allAudios.forEach((audio, idx) => {
          try {
            // Durumlarını durdur
            audio.pause();
            audio.currentTime = 0;
            
            // Önemli: ses elementlerini DOM'dan kaldırma veya src temizleme yok
            // Sadece durdur, loop'u kapat
            audio.loop = false;
            
            console.log(`Audio element #${idx} durduruldu`);
          } catch (e) {}
        });

        // 3. Sayfadaki diğer medya elementlerini durdur
        const mediaElements = document.querySelectorAll('video, embed, object');
        mediaElements.forEach(media => {
          try {
            if ('pause' in media) (media as any).pause();
          } catch (e) {}
        });

        // 4. Konuşma sentezleyicisini durdur
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        
        console.log('🔊 SES DURDURMA TAMAMLANDI!');
      } catch (e) {
        console.error('Ses durdurma işlemi sırasında hata:', e);
      }
    };
    
    if (waiterCallActive) {
      // Eğer zaten aktifse, durdur
      stopAllAudioPlayback();
      setWaiterCallActive(false);
      
      try {
        // Aktif çağrıları bul ve iptal et
        const { supabase } = await import('../lib/supabase');
        await supabase
          .from('waiter_calls')
          .delete()
          .eq('table_number', tableNumber)
          .eq('call_type', 'waiter')
          .eq('status', 'pending');
      } catch (error) {
        console.error('Garson çağrısı iptal edilirken hata:', error);
      }
    } else {
      // Aktif değilse başlat
      stopAllAudioPlayback(); // Önce diğer tüm sesleri durdur
      
      // Ses döngüsünü başlat
      startNotificationLoop('waiter_call', tableNumber);
      setWaiterCallActive(true);
      
      // Ayrıca bildirim sistemine bildirim gönder
      playNotificationSound('waiter_call', 1.0, true, tableNumber);
      
      // Supabase'e waiter_calls tablosuna kayıt ekle
      try {
        const { supabase } = await import('../lib/supabase');
        const { data: tableData } = await supabase
          .from('tables')
          .select('id, name')
          .eq('table_number', tableNumber)
          .single();
        
        const tableName = tableData?.name || `Masa ${tableNumber}`;
        
        const { data: restaurant } = await supabase
          .from('restaurants')
          .select('id')
          .eq('is_active', true)
          .single();
        
        if (!restaurant?.id) {
          console.error('Restaurant ID bulunamadı');
          return;
        }
        
        // Önce mevcut çağrıları temizle
        await supabase
          .from('waiter_calls')
          .delete()
          .eq('table_number', tableNumber)
          .eq('call_type', 'waiter')
          .eq('status', 'pending');
          
        // Yeni çağrı oluştur
        await supabase
          .from('waiter_calls')
          .insert({
            restaurant_id: restaurant.id,
            table_id: tableData?.id || '00000000-0000-0000-0000-000000000000',
            table_number: tableNumber,
            table_name: tableName,
            call_type: 'waiter',
            status: 'pending'
          });
      } catch (error) {
        console.error('Garson çağrısı kaydedilirken hata:', error);
      }
    }
  };

  const handleKozIsteme = async () => {
    // Ses durdurma fonksiyonu - ENGELLEMESİZ SÜRÜM
    const stopAllAudioPlayback = () => {
      console.log('🔊 SES DURDURMA BAŞLATILIYOR!');
      
      try {
        // 1. Tüm bildirim sesleri ve döngülerini durdur
        stopAllNotificationLoops();
        stopAllNotificationSounds();
        
        // 2. Bütün audio elementlerini bul ve durdur
        const allAudios = document.querySelectorAll('audio');
        console.log(`Bulunan ses elementi sayısı: ${allAudios.length}`);
        
        // Tüm audio elementlerini döngüyle durdur
        allAudios.forEach((audio, idx) => {
          try {
            // Durumlarını durdur
            audio.pause();
            audio.currentTime = 0;
            
            // Önemli: ses elementlerini DOM'dan kaldırma veya src temizleme yok
            // Sadece durdur, loop'u kapat
            audio.loop = false;
            
            console.log(`Audio element #${idx} durduruldu`);
          } catch (e) {}
        });

        // 3. Sayfadaki diğer medya elementlerini durdur
        const mediaElements = document.querySelectorAll('video, embed, object');
        mediaElements.forEach(media => {
          try {
            if ('pause' in media) (media as any).pause();
          } catch (e) {}
        });

        // 4. Konuşma sentezleyicisini durdur
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        
        console.log('🔊 SES DURDURMA TAMAMLANDI!');
      } catch (e) {
        console.error('Ses durdurma işlemi sırasında hata:', e);
      }
    };
    
    if (kozIstemeActive) {
      // Eğer zaten aktifse, durdur
      stopAllAudioPlayback();
      setKozIstemeActive(false);
      
      try {
        // Aktif çağrıları bul ve iptal et
        const { supabase } = await import('../lib/supabase');
        await supabase
          .from('waiter_calls')
          .delete()
          .eq('table_number', tableNumber)
          .eq('call_type', 'coal')
          .eq('status', 'pending');
      } catch (error) {
        console.error('Köz isteği iptal edilirken hata:', error);
      }
    } else {
      // Aktif değilse başlat
      stopAllAudioPlayback(); // Önce diğer tüm sesleri durdur
      
      // Ses döngüsünü başlat
      startNotificationLoop('table_transfer', tableNumber);
      setKozIstemeActive(true);
      
      // Ayrıca bildirim sistemine bildirim gönder
      playNotificationSound('table_transfer', 1.0, true, tableNumber);
      
      // Supabase'e waiter_calls tablosuna kayıt ekle
      try {
        const { supabase } = await import('../lib/supabase');
        const { data: tableData } = await supabase
          .from('tables')
          .select('id, name')
          .eq('table_number', tableNumber)
          .single();
        
        const tableName = tableData?.name || `Masa ${tableNumber}`;
        
        const { data: restaurant } = await supabase
          .from('restaurants')
          .select('id')
          .eq('is_active', true)
          .single();
        
        if (!restaurant?.id) {
          console.error('Restaurant ID bulunamadı');
          return;
        }
        
        // Önce mevcut çağrıları temizle
        await supabase
          .from('waiter_calls')
          .delete()
          .eq('table_number', tableNumber)
          .eq('call_type', 'coal')
          .eq('status', 'pending');
          
        // Yeni çağrı oluştur
        await supabase
          .from('waiter_calls')
          .insert({
            restaurant_id: restaurant.id,
            table_id: tableData?.id || '00000000-0000-0000-0000-000000000000',
            table_number: tableNumber,
            table_name: tableName,
            call_type: 'coal',
            status: 'pending'
          });
      } catch (error) {
        console.error('Köz isteği kaydedilirken hata:', error);
      }
    }
  };

  return (
    <div className="flex gap-2 mt-3">
      <button
        onClick={handleWaiterCall}
        className={`flex items-center justify-center p-2 rounded-lg ${
          waiterCallActive ? 'bg-red-600 text-white' : 'bg-blue-100 text-blue-800'
        }`}
      >
        <Bell className="mr-1 h-4 w-4" />
        <span>{waiterCallActive ? 'Çağrıyı İptal Et' : 'Garson Çağır'}</span>
      </button>
      
      <button
        onClick={handleKozIsteme}
        className={`flex items-center justify-center p-2 rounded-lg ${
          kozIstemeActive ? 'bg-red-600 text-white' : 'bg-yellow-100 text-yellow-800'
        }`}
      >
        <Coffee className="mr-1 h-4 w-4" />
        <span>{kozIstemeActive ? 'İptal Et' : 'Köz İste'}</span>
      </button>
    </div>
  );
};

export default TableCallButtons;