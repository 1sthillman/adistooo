import { supabase } from './supabase'
import { debugLog } from './debugConsole'

/**
 * Supabase bağlantısını test etmek için kullanılır
 */
export const testSupabaseConnection = async () => {
  try {
    // Log kaldırıldı
    
    // Basit bir sorgu ile bağlantıyı test et
    const { data, error } = await supabase
      .from('tables')
      .select('count')
      .limit(1)
      .single()
    
    if (error) {
      debugLog('Supabase bağlantı testi başarısız', error, 'error')
      return { success: false, error: error.message }
    }
    
    // Log kaldırıldı
    return { success: true, data }
  } catch (err: any) {
    debugLog('Supabase bağlantı testi sırasında beklenmeyen hata', err, 'error')
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Belirli bir restoran için masaları yükler
 */
export const loadRestaurantTables = async (restaurantId: string) => {
  try {
    // Log kaldırıldı
    
    // Önce restoran bağlamını ayarla
    try {
      const { error: contextError } = await supabase.rpc('set_restaurant_context', {
        restaurant_id: restaurantId
      })
      
      if (contextError) {
        debugLog('Restoran bağlamı ayarlanamadı', contextError, 'warning')
      }
    } catch (err) {
      debugLog('Restoran bağlamı ayarlanırken hata', err, 'warning')
    }
    
    // Masaları yükle
    const { data: tables, error: tablesError } = await supabase
      .from('tables')
      .select('*')
      .eq('restaurant_id', restaurantId)
    
    if (tablesError) {
      debugLog('Masalar yüklenirken hata', tablesError, 'error')
      return { success: false, error: tablesError.message }
    }
    
    // Log kaldırıldı
    return { success: true, tables }
  } catch (err: any) {
    debugLog('Masalar yüklenirken beklenmeyen hata', err, 'error')
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Belirli bir restoran için ürünleri yükler
 */
export const loadRestaurantProducts = async (restaurantId: string) => {
  try {
    // Log kaldırıldı
    
    // Masaları yükle
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*, categories(*)')
      .eq('restaurant_id', restaurantId)
    
    if (productsError) {
      debugLog('Ürünler yüklenirken hata', productsError, 'error')
      return { success: false, error: productsError.message }
    }
    
    // Log kaldırıldı
    return { success: true, products }
  } catch (err: any) {
    debugLog('Ürünler yüklenirken beklenmeyen hata', err, 'error')
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Belirli bir restoran için kategorileri yükler
 */
export const loadRestaurantCategories = async (restaurantId: string, type: 'table' | 'product') => {
  try {
    // Log kaldırıldı
    
    // Kategorileri yükle
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('type', type)
    
    if (categoriesError) {
      debugLog('Kategoriler yüklenirken hata', categoriesError, 'error')
      return { success: false, error: categoriesError.message }
    }
    
    // Log kaldırıldı
    return { success: true, categories }
  } catch (err: any) {
    debugLog('Kategoriler yüklenirken beklenmeyen hata', err, 'error')
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}