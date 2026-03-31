import { supabase } from './supabase'

/**
 * Masaları yüklemek için kullanılan fonksiyon
 * @param restaurantId Restoran ID'si
 */
export async function loadTables(restaurantId: string) {
  console.log('📋 Masalar yükleniyor...')
  console.log('🏢 Restoran ID:', restaurantId)
  
  try {
    // Önce restoran bağlamını ayarla
    await supabase.rpc('set_restaurant_context', {
      restaurant_id: restaurantId
    })
    
    // Masaları yükle
    const { data: tables, error } = await supabase
      .from('tables')
      .select('*')
      .eq('restaurant_id', restaurantId)
    
    if (error) {
      console.error('❌ Masalar yüklenirken hata:', error)
      return { success: false, error: error.message }
    }
    
    if (!tables || tables.length === 0) {
      console.warn('⚠️ Hiç masa bulunamadı!')
      
      // Test masaları oluştur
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
    
    console.log(`✅ ${tables.length} masa başarıyla yüklendi`)
    return { success: true, tables }
  } catch (err: any) {
    console.error('❌ Masalar yüklenirken beklenmeyen hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Ürünleri yüklemek için kullanılan fonksiyon
 * @param restaurantId Restoran ID'si
 */
export async function loadProducts(restaurantId: string) {
  console.log('📋 Ürünler yükleniyor...')
  console.log('🏢 Restoran ID:', restaurantId)
  
  try {
    // Önce restoran bağlamını ayarla
    await supabase.rpc('set_restaurant_context', {
      restaurant_id: restaurantId
    })
    
    // Ürünleri yükle
    const { data: products, error } = await supabase
      .from('products')
      .select('*')
      .eq('restaurant_id', restaurantId)
    
    if (error) {
      console.error('❌ Ürünler yüklenirken hata:', error)
      return { success: false, error: error.message }
    }
    
    if (!products || products.length === 0) {
      console.warn('⚠️ Hiç ürün bulunamadı!')
      
      // Test ürünleri oluştur
      const testProducts = [
        { name: 'Test Ürün 1', price: 10.99, restaurant_id: restaurantId, is_available: true },
        { name: 'Test Ürün 2', price: 15.99, restaurant_id: restaurantId, is_available: true },
        { name: 'Test Ürün 3', price: 8.99, restaurant_id: restaurantId, is_available: true }
      ]
      
      const { data: createdProducts, error: createError } = await supabase
        .from('products')
        .insert(testProducts)
        .select()
      
      if (createError) {
        console.error('❌ Test ürünleri oluşturulurken hata:', createError)
        return { success: false, error: createError.message }
      }
      
      console.log('✅ Test ürünleri oluşturuldu:', createdProducts)
      return { success: true, products: createdProducts }
    }
    
    console.log(`✅ ${products.length} ürün başarıyla yüklendi`)
    return { success: true, products }
  } catch (err: any) {
    console.error('❌ Ürünler yüklenirken beklenmeyen hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Kategorileri yüklemek için kullanılan fonksiyon
 * @param restaurantId Restoran ID'si
 * @param type Kategori tipi (table veya product)
 */
export async function loadCategories(restaurantId: string, type: 'table' | 'product') {
  console.log(`📋 ${type} kategorileri yükleniyor...`)
  console.log('🏢 Restoran ID:', restaurantId)
  
  try {
    // Önce restoran bağlamını ayarla
    await supabase.rpc('set_restaurant_context', {
      restaurant_id: restaurantId
    })
    
    // Kategorileri yükle
    const { data: categories, error } = await supabase
      .from('categories')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('type', type)
    
    if (error) {
      console.error('❌ Kategoriler yüklenirken hata:', error)
      return { success: false, error: error.message }
    }
    
    console.log(`✅ ${categories?.length || 0} kategori başarıyla yüklendi`)
    return { success: true, categories: categories || [] }
  } catch (err: any) {
    console.error('❌ Kategoriler yüklenirken beklenmeyen hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}

/**
 * Siparişleri yüklemek için kullanılan fonksiyon
 * @param restaurantId Restoran ID'si
 * @param waiterId Garson ID'si (opsiyonel)
 */
export async function loadOrders(restaurantId: string, waiterId?: string) {
  console.log('📋 Siparişler yükleniyor...')
  console.log('🏢 Restoran ID:', restaurantId)
  if (waiterId) console.log('👤 Garson ID:', waiterId)
  
  try {
    // Önce restoran bağlamını ayarla
    await supabase.rpc('set_restaurant_context', {
      restaurant_id: restaurantId
    })
    
    // Siparişleri yükle
    let query = supabase
      .from('orders')
      .select('*, tables(*), items:order_items(*)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
    
    // Eğer garson ID'si verilmişse, sadece o garsona ait siparişleri getir
    if (waiterId) {
      query = query.eq('waiter_id', waiterId)
    }
    
    const { data: orders, error } = await query
    
    if (error) {
      console.error('❌ Siparişler yüklenirken hata:', error)
      return { success: false, error: error.message }
    }
    
    console.log(`✅ ${orders?.length || 0} sipariş başarıyla yüklendi`)
    return { success: true, orders: orders || [] }
  } catch (err: any) {
    console.error('❌ Siparişler yüklenirken beklenmeyen hata:', err)
    return { success: false, error: err.message || 'Bilinmeyen hata' }
  }
}








