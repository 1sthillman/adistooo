import { supabase } from './supabase'

/**
 * Kullanıcı veya personel girişi için yardımcı fonksiyon
 * Bu fonksiyon, email ve şifre ile kullanıcı veya personel girişi yapar
 */
export const loginWithEmailPassword = async (email: string, password: string, userType: string) => {
  try {
    console.log('🔐 Giriş işlemi başlatılıyor...')
    console.log(`📧 Email: ${email}`)
    console.log(`👤 Rol: ${userType}`)
    
    // ADIM 1: DOĞRUDAN VERİTABANI SORGULAMA - USERS
    console.log('🔍 Users tablosunda aranıyor...')
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
    
    if (usersError) {
      console.error('❌ Veritabanı hatası:', usersError)
      return { success: false, error: 'Giriş yapılırken bir hata oluştu' }
    }
    
    console.log(`✅ ${users?.length || 0} kullanıcı bulundu`)
    
    // Email'e göre filtreleme işlemini JavaScript tarafında yap
    const matchingUsers = users?.filter(u => 
      u.email.toLowerCase() === email.toLowerCase()
    )
    
    console.log(`✅ ${matchingUsers?.length || 0} eşleşen kullanıcı bulundu`)
    
    // Kullanıcı bulunduysa şifre kontrolü ve rol kontrolü
    const user = matchingUsers?.find(u => 
      (userType === 'admin' ? true : u.role === userType) && 
      u.password === password
    )
    
    if (user) {
      console.log('✅ Kullanıcı doğrulandı:', user)
      
      // Restoran bilgilerini al
      console.log('🏢 Restoran bilgileri alınıyor...')
      const { data: restaurant, error: restaurantError } = await supabase
        .from('restaurants')
        .select('*')
        .eq('id', user.restaurant_id)
        .single()
        
      if (restaurantError) {
        console.error('❌ Restoran bilgileri alınamadı:', restaurantError)
        return { success: false, error: 'Restoran bilgileri alınamadı' }
      }
      
      console.log('✅ Restoran bilgileri alındı:', restaurant)
      
      // RLS için restoran bağlamını ayarla
      console.log('🔒 Restoran bağlamı ayarlanıyor...')
      try {
        const { error: contextError } = await supabase.rpc('set_restaurant_context', {
          restaurant_id: user.restaurant_id
        })
        
        if (contextError) {
          console.warn('⚠️ Restoran bağlamı ayarlanamadı:', contextError)
        } else {
          console.log('✅ Restoran bağlamı ayarlandı')
        }
      } catch (err) {
        console.warn('⚠️ Restoran bağlamı ayarlanırken hata:', err)
      }
      
      // Kullanıcı ve restoran bilgilerini döndür
      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          restaurant_id: user.restaurant_id,
          full_name: user.full_name || user.email.split('@')[0]
        },
        restaurant
      }
    } else if (matchingUsers?.length > 0) {
      // Kullanıcı var ama şifre veya rol yanlış
      const matchedUser = matchingUsers[0]
      
      // Şifre kontrolü
      if (matchedUser.password !== password) {
        console.error('❌ Şifre yanlış')
        return { success: false, error: 'Hatalı şifre. Lütfen tekrar deneyin.' }
      }
      
      // Rol kontrolü
      if (userType !== 'admin' && matchedUser.role !== userType) {
        console.error(`❌ Kullanıcı ${userType} rolüne sahip değil`)
        return { success: false, error: `Bu email adresi ${userType} rolüne sahip değil.` }
      }
    }
    
    // ADIM 2: DOĞRUDAN VERİTABANI SORGULAMA - STAFF
    console.log('🔍 Staff tablosunda aranıyor...')
    const { data: staffMembers, error: staffError } = await supabase
      .from('staff')
      .select('*')
      
    if (staffError) {
      console.error('❌ Veritabanı hatası:', staffError)
      return { success: false, error: 'Giriş yapılırken bir hata oluştu' }
    }
    
    console.log(`✅ ${staffMembers?.length || 0} personel bulundu`)
    
    // Email'e göre filtreleme işlemini JavaScript tarafında yap
    const matchingStaff = staffMembers?.filter(s => 
      s.email?.toLowerCase() === email.toLowerCase()
    )
    
    console.log(`✅ ${matchingStaff?.length || 0} eşleşen personel bulundu`)
    
    // Personel bulunduysa şifre kontrolü ve rol kontrolü
    const staff = matchingStaff?.find(s => 
      s.role === userType && 
      s.password === password
    )
    
    if (staff) {
      console.log('✅ Personel doğrulandı:', staff)
      
      // Restoran bilgilerini al
      console.log('🏢 Restoran bilgileri alınıyor...')
      const { data: restaurant, error: restaurantError } = await supabase
        .from('restaurants')
        .select('*')
        .eq('id', staff.restaurant_id)
        .single()
        
      if (restaurantError) {
        console.error('❌ Restoran bilgileri alınamadı:', restaurantError)
        return { success: false, error: 'Restoran bilgileri alınamadı' }
      }
      
      console.log('✅ Restoran bilgileri alındı:', restaurant)
      
      // RLS için restoran bağlamını ayarla
      console.log('🔒 Restoran bağlamı ayarlanıyor...')
      try {
        const { error: contextError } = await supabase.rpc('set_restaurant_context', {
          restaurant_id: staff.restaurant_id
        })
        
        if (contextError) {
          console.warn('⚠️ Restoran bağlamı ayarlanamadı:', contextError)
        } else {
          console.log('✅ Restoran bağlamı ayarlandı')
        }
      } catch (err) {
        console.warn('⚠️ Restoran bağlamı ayarlanırken hata:', err)
      }
      
      // Personel ve restoran bilgilerini döndür
      return {
        success: true,
        user: {
          id: staff.id,
          email: staff.email,
          role: staff.role,
          restaurant_id: staff.restaurant_id,
          full_name: `${staff.first_name || ''} ${staff.last_name || ''}`.trim() || staff.email?.split('@')[0] || ''
        },
        restaurant
      }
    } else if (matchingStaff?.length > 0) {
      // Personel var ama şifre veya rol yanlış
      const matchedStaff = matchingStaff[0]
      
      // Şifre kontrolü
      if (matchedStaff.password !== password) {
        console.error('❌ Şifre yanlış')
        return { success: false, error: 'Hatalı şifre. Lütfen tekrar deneyin.' }
      }
      
      // Rol kontrolü
      if (matchedStaff.role !== userType) {
        console.error(`❌ Personel ${userType} rolüne sahip değil`)
        return { success: false, error: `Bu email adresi ${userType} rolüne sahip değil.` }
      }
    }
    
    // Kullanıcı veya personel bulunamadıysa
    console.error('❌ Kullanıcı bulunamadı')
    return { success: false, error: 'Kullanıcı bulunamadı. Lütfen email adresinizi kontrol ediniz.' }
  } catch (err: any) {
    console.error('❌ Giriş hatası:', err)
    return { success: false, error: err.message || 'Giriş sırasında bir hata oluştu.' }
  }
}

/**
 * Kullanıcının oturum durumunu kontrol eden fonksiyon
 * Bu fonksiyon, localStorage'daki bilgileri kullanarak oturumun geçerli olup olmadığını kontrol eder
 */
export const checkSession = async () => {
  try {
    // LocalStorage'dan kullanıcı ve restoran bilgilerini al
    const userStr = localStorage.getItem('user')
    const restaurantStr = localStorage.getItem('restaurant')
    const auth = localStorage.getItem('auth')
    
    if (!userStr || !restaurantStr || auth !== 'true') {
      return { isAuthenticated: false }
    }
    
    const user = JSON.parse(userStr)
    const restaurant = JSON.parse(restaurantStr)
    
    if (!user?.id || !restaurant?.id) {
      return { isAuthenticated: false }
    }
    
    // RLS için restoran bağlamını ayarla
    try {
      await supabase.rpc('set_restaurant_context', {
        restaurant_id: user.restaurant_id
      })
    } catch (err) {
      // Hata olsa bile devam et
    }
    
    return {
      isAuthenticated: true,
      user,
      restaurant
    }
  } catch (err) {
    return { isAuthenticated: false }
  }
}

/**
 * Kullanıcı çıkışı için yardımcı fonksiyon
 * Bu fonksiyon, localStorage'daki bilgileri temizler
 */
export const logout = () => {
  localStorage.removeItem('user')
  localStorage.removeItem('restaurant')
  localStorage.removeItem('auth')
  
  // Ana sayfaya yönlendir - Tam URL kullan
  const baseUrl = window.location.origin
  window.location.href = `${baseUrl}/login`
}

/**
 * Kullanıcının rolüne göre yönlendirme için yardımcı fonksiyon
 */
export const redirectToRolePage = (role: string) => {
  let redirectPath = '/dashboard'
  
  switch (role) {
    case 'admin':
      redirectPath = '/dashboard'
      break
    case 'cashier':
      redirectPath = '/cashier'
      break
    case 'waiter':
      redirectPath = '/waiter'
      break
    case 'kitchen':
      redirectPath = '/kitchen'
      break
  }
  
  return redirectPath
}
