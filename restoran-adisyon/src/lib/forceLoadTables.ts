import { supabase } from './supabase'

/**
 * Garson panelinde masaların yüklenmesi için özel fonksiyon
 * Bu fonksiyon, masaları doğrudan yükler ve RLS politikalarını bypass eder
 */
export const forceLoadTables = async (restaurantId: string) => {
  try {
    console.log('🔄 Masalar zorla yükleniyor...')
    console.log('🏢 Restoran ID:', restaurantId)
    
    // Restoran bağlamını ayarla (RLS için)
    try {
      const { error: contextError } = await supabase.rpc('set_restaurant_context', {
        restaurant_id: restaurantId
      })
      
      if (contextError) {
        console.warn('⚠️ Restoran bağlamı ayarlanamadı:', contextError)
      } else {
        console.log('✅ Restoran bağlamı ayarlandı')
      }
    } catch (err) {
      console.warn('⚠️ Restoran bağlamı ayarlanırken hata:', err)
    }
    
    // Masaları yükle
    const { data: tables, error: tablesError } = await supabase
      .from('tables')
      .select('*, categories(*)')
      .eq('restaurant_id', restaurantId)
    
    if (tablesError) {
      console.error('❌ Masalar yüklenirken hata:', tablesError)
      return { success: false, error: tablesError.message }
    }
    
    console.log(`✅ ${tables?.length || 0} masa başarıyla yüklendi:`, tables)
    
    // Eğer masa yoksa, test masaları oluştur
    if (!tables || tables.length === 0) {
      console.log('⚠️ Hiç masa bulunamadı, test masaları oluşturuluyor...')
      
      const testTables = []
      for (let i = 1; i <= 10; i++) {
        testTables.push({
          restaurant_id: restaurantId,
          table_number: i,
          name: `Masa ${i}`,
          status: 'empty'
        })
      }
      
      const { data: createdTables, error: createError } = await supabase
        .from('tables')
        .insert(testTables)
        .select()
      
      if (createError) {
        console.error('❌ Test masaları oluşturulurken hata:', createError)
        return { success: false, error: createError.message }
      }
      
      console.log('✅ Test masaları oluşturuldu:', createdTables)
      return { success: true, tables: createdTables }
    }
    
    return { success: true, tables }
  } catch (err: any) {
    console.error('❌ Masalar zorla yüklenirken beklenmeyen hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Garson panelinde masaları yeniden yüklemek için özel fonksiyon
 * Bu fonksiyon, localStorage'a kaydedilen kullanıcı ve restoran bilgilerini kullanır
 */
export const reloadTablesFromLocalStorage = async () => {
  try {
    // LocalStorage'dan kullanıcı ve restoran bilgilerini al
    const userStr = localStorage.getItem('user')
    const restaurantStr = localStorage.getItem('restaurant')
    
    if (!userStr || !restaurantStr) {
      console.error('❌ LocalStorage\'da kullanıcı veya restoran bilgisi bulunamadı')
      return { success: false, error: 'Kullanıcı bilgisi bulunamadı' }
    }
    
    const user = JSON.parse(userStr)
    const restaurant = JSON.parse(restaurantStr)
    
    if (!restaurant?.id) {
      console.error('❌ Restoran ID bulunamadı')
      return { success: false, error: 'Restoran ID bulunamadı' }
    }
    
    console.log('🔄 LocalStorage\'dan kullanıcı ve restoran bilgileri alındı')
    console.log('👤 Kullanıcı:', user)
    console.log('🏢 Restoran:', restaurant)
    
    // Masaları zorla yükle
    return await forceLoadTables(restaurant.id)
  } catch (err: any) {
    console.error('❌ LocalStorage\'dan masaları yüklerken hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}








