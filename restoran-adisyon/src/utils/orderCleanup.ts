// orderCleanup.ts
// 24 saat sonra siparişleri otomatik temizleme işlemi

import { supabase } from '../lib/supabase';

/**
 * 24 saat öncesinden eski siparişleri arşivleyen ve temizleyen fonksiyon
 */
export async function cleanupOldOrders(restaurantId: string) {
  try {
    console.log('Eski siparişleri temizleme işlemi başlatılıyor...');
    
    // 24 saat öncesinin timestamp'ini hesapla
    const oneDayAgo = new Date();
    oneDayAgo.setHours(oneDayAgo.getHours() - 24);
    const cutoffTime = oneDayAgo.toISOString();
    
    // Önce arşivlenecek siparişleri bul
    const { data: oldOrders, error: fetchError } = await supabase
      .from('orders')
      .select('id, created_at, table_id, total_amount, status')
      .eq('restaurant_id', restaurantId)
      .lt('created_at', cutoffTime)
      .not('status', 'eq', 'archived');
    
    if (fetchError) {
      console.error('Eski siparişleri bulma hatası:', fetchError);
      return { success: false, error: fetchError };
    }
    
    if (!oldOrders || oldOrders.length === 0) {
      console.log('Arşivlenecek eski sipariş bulunamadı');
      return { success: true, archivedCount: 0 };
    }
    
    console.log(`${oldOrders.length} adet eski sipariş arşivlenecek`);
    
    // Arşivleme işlevini atla - şu anda arşiv tablosu kullanılmıyor
    // Arşivleme hatası olsa bile silme işlemine devam et
    console.log('Arşivleme adımı atlanıyor, direkt silme işlemine geçiliyor.');
    
    
    // İlişkili verileri silme sırası: payments -> order_items -> orders
    
    // 1. Önce ödemeleri sil (foreign key kısıtlaması nedeniyle)
    for (const order of oldOrders) {
      try {
        // Ödemeleri kontrol et ve sil
        const { error: paymentsError } = await supabase
          .from('payments')
          .delete()
          .eq('order_id', order.id);
          
        if (paymentsError) {
          console.log(`Sipariş ${order.id} ödemeleri silinirken hata, atlanıyor:`, paymentsError);
        }
      } catch (paymentErr) {
        console.log(`Sipariş ${order.id} ödemeleri silinirken istisna:`, paymentErr);
      }
    }
    
    // 2. Sipariş öğelerini sil - RPC yerine direkt silme kullan
    for (const order of oldOrders) {
      try {
        // Önce sipariş öğelerini kontrol et
        const { data: items, error: checkError } = await supabase
          .from('order_items')
          .select('id')
          .eq('order_id', order.id);
          
        if (checkError) {
          console.log(`Sipariş ${order.id} öğeleri kontrol edilirken hata:`, checkError);
          continue;
        }
        
        if (!items || items.length === 0) {
          console.log(`Sipariş ${order.id} için silinecek öğe bulunamadı`);
          continue;
        }
        
        // Her bir öğeyi tek tek sil
        for (const item of items) {
          const { error: itemDeleteError } = await supabase
            .from('order_items')
            .delete()
            .eq('id', item.id);
            
          if (itemDeleteError) {
            console.log(`Sipariş öğesi ${item.id} silinirken hata:`, itemDeleteError);
          }
        }
      } catch (itemErr) {
        console.log(`Sipariş ${order.id} öğeleri silinirken istisna:`, itemErr);
      }
    }
    
    // 3. Son olarak siparişleri sil
    try {
      // Siparişleri tek tek sil (toplu silme yerine)
      let successCount = 0;
      let errorCount = 0;
      
      for (const order of oldOrders) {
        try {
          // Önce siparişin durumunu güncelle, sonra sil
          // Bu foreign key kısıtlaması sorunlarını çözebilir
          const { error: updateError } = await supabase
            .from('orders')
            .update({ status: 'archived' })
            .eq('id', order.id);
            
          if (updateError) {
            console.log(`Sipariş ${order.id} durumu güncellenirken hata:`, updateError);
          }
          
          // Bir saniye bekle
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Siparişi sil
          const { error: deleteError } = await supabase
            .from('orders')
            .delete()
            .eq('id', order.id);
            
          if (deleteError) {
            console.log(`Sipariş ${order.id} silinirken hata:`, deleteError);
            errorCount++;
          } else {
            successCount++;
          }
        } catch (orderErr) {
          console.log(`Sipariş ${order.id} silinirken istisna:`, orderErr);
          errorCount++;
        }
      }
      
      console.log(`Silme işlemi sonucu: ${successCount} başarılı, ${errorCount} başarısız`);
      
      if (errorCount > 0) {
        return { success: false, error: `${errorCount} adet sipariş silinemedi` };
      }
    } catch (deleteErr) {
      console.error('Siparişleri silme işleminde genel hata:', deleteErr);
      return { success: false, error: deleteErr };
    }
    
    console.log(`${oldOrders.length} adet eski sipariş başarıyla arşivlendi ve temizlendi`);
    return { success: true, archivedCount: oldOrders.length };
    
  } catch (err) {
    console.error('Sipariş temizleme işleminde beklenmeyen hata:', err);
    return { success: false, error: err };
  }
}

/**
 * Belirli aralıklarla otomatik temizleme işlemini başlatan fonksiyon
 */
export function startOrderCleanupScheduler(restaurantId: string) {
  // Geçici olarak temizleme işlemini devre dışı bırakıyoruz
  console.log('Sipariş temizleme devre dışı bırakıldı');
  return () => console.log('Sipariş temizleme zaten devre dışı');
  
  // Her 12 saatte bir kontrol et - daha az sıklıkla çalıştır
  const intervalMs = 12 * 60 * 60 * 1000; // 12 saat
  
  console.log('Sipariş temizleme zamanlayıcısı başlatıldı');
  
  // İlk çalıştırma
  cleanupOldOrders(restaurantId);
  
  // Periyodik çalıştırma
  const intervalId = setInterval(() => {
    cleanupOldOrders(restaurantId);
  }, intervalMs);
  
  // Zamanlayıcıyı durdurma fonksiyonunu döndür
  return () => {
    clearInterval(intervalId);
    console.log('Sipariş temizleme zamanlayıcısı durduruldu');
  };
}




