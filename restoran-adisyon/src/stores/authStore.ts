import { create } from 'zustand'
import { supabase, setRestaurantContext, setAuthHeaders, setRestaurantClaim } from '../lib/supabase'

export interface Restaurant {
  id: string
  name: string
  email: string
  phone?: string
  address?: string
  subscription_status: string
  subscription_package?: string
  subscription_end?: string
  trial_end_date?: string
  created_at: string
  max_tables: number
}

interface User {
  id: string
  restaurant_id: string
  email: string
  role: 'admin' | 'cashier' | 'waiter' | 'kitchen'
  full_name: string
  phone?: string
  is_active: boolean
  created_at: string
}

interface AuthState {
  user: User | null
  restaurant: Restaurant | null
  loading: boolean
  isAuthenticated: boolean
  error: string | null
  
  // Fonksiyonlar
  login: (email: string, password: string, userType?: string) => Promise<any>
  register: (email: string, password: string, restaurantName: string, fullName: string, phone?: string) => Promise<void>
  logout: () => Promise<void>
  checkSession: () => Promise<void>
  isSubscriptionValid: () => boolean
}



export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  restaurant: null,
  loading: true,
  isAuthenticated: false,
  error: null,
  
  // Giriş yap
  login: async (email: string, password: string, userType = 'admin') => {
    try {
      set({ loading: true, error: null })
      
      // Önce localStorage'dan eski verileri temizle
      localStorage.removeItem('current_restaurant_id')
      localStorage.removeItem('supabase.auth.token')
      
      // Önce mevcut oturumu temizle
      try {
        await supabase.auth.signOut()
      } catch (e) {
        // Devam et
      }
      
      console.log(`Giriş denemesi: email=${email}, userType=${userType}`)
      
      // Havale yöneticisi için özel kontrol
      if (email === 'adistoww@gmail.com' && password === 'adistoo2024') {
        console.log('Havale yöneticisi girişi algılandı')
        
        // Doğrudan staff tablosuna kaydedelim
        const { data: existingStaff, error: staffCheckError } = await supabase
          .from('staff')
          .select('*')
          .eq('email', 'adistoww@gmail.com')
          .maybeSingle()
        
        let restaurantId = ''
        
        if (!existingStaff) {
          // Önce bir restaurant kaydı oluştur
          const { data: restaurant, error: restaurantError } = await supabase
            .from('restaurants')
            .insert({
              name: 'Havale Yönetim',
              email: 'adistoww@gmail.com',
              subscription_status: 'active',
              max_tables: 10
            })
            .select()
            .single()
          
          if (restaurantError) {
            console.error('Restaurant oluşturma hatası:', restaurantError)
          } else {
            restaurantId = restaurant.id
            
            // Şimdi staff kaydı oluştur
            const { error: staffError } = await supabase
              .from('staff')
              .insert({
                restaurant_id: restaurant.id,
                email: 'adistoww@gmail.com',
                password: 'adistoo2024',
                role: 'admin',
                first_name: 'Havale',
                last_name: 'Yönetici',
                is_active: true
              })
            
            if (staffError) {
              console.error('Staff oluşturma hatası:', staffError)
            }
          }
        } else {
          restaurantId = existingStaff.restaurant_id
        }
        
        // Auth kullanıcısı oluştur
        try {
          const { data: authUser, error: authError } = await supabase.auth.signUp({
            email: 'adistoww@gmail.com',
            password: 'adistoo2024'
          })
          
          if (authError && !authError.message.includes('already registered')) {
            console.log('Auth kullanıcı oluşturma hatası:', authError)
          }
        } catch (e) {
          console.log('Auth kayıt hatası:', e)
        }
        
        // Giriş yap - önce staff tablosundan
        const { data: staffData, error: staffLoginError } = await supabase
          .from('staff')
          .select('*')
          .eq('email', 'adistoww@gmail.com')
          .eq('password', 'adistoo2024')
          .single()
        
        if (staffData) {
          console.log('Staff tablosundan giriş başarılı:', staffData)
          
          // Kullanıcı bilgilerini oluştur
          const userData = {
            id: staffData.id,
            restaurant_id: staffData.restaurant_id,
            email: staffData.email,
            role: staffData.role,
            full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
            is_active: staffData.is_active,
            created_at: staffData.created_at
          }
          
          // Restaurant bilgilerini al
          const { data: restaurantData } = await supabase
            .from('restaurants')
            .select('*')
            .eq('id', staffData.restaurant_id)
            .single()
          
          // LocalStorage'a kaydet
          localStorage.setItem('current_restaurant_id', staffData.restaurant_id)
          localStorage.setItem('user_email', staffData.email)
          
          // State'i güncelle
          set({
            user: userData,
            restaurant: restaurantData,
            isAuthenticated: true,
            loading: false
          })
          
          console.log('Havale yöneticisi girişi başarılı:', userData)
          return { user: userData, restaurant: restaurantData, redirectTo: '/admin/bank-transfers' }
        }
      }
      
      // Email küçük harfe çevir
      const lowerEmail = email.toLowerCase();
      
      // 1. ADIM: Doğrudan staff tablosundan kullanıcı bilgilerini al
      console.log(`Staff tablosunda kullanıcı aranıyor: email=${lowerEmail}, password=${password}`)
      
      const { data: staffData, error: staffError } = await supabase
        .from('staff')
        .select('*')
        .eq('email', lowerEmail)
        .eq('password', password)
        .maybeSingle()
        
      console.log('Staff sorgu sonucu:', { data: staffData, error: staffError })
      
      // Restaurant bilgilerini ayrı sorgu ile al
      let restaurantData = null
      if (!staffError && staffData) {
        const { data: restData, error: restError } = await supabase
          .from('restaurants')
          .select('*')
          .eq('id', staffData.restaurant_id)
          .single()
          
        if (!restError) {
          restaurantData = restData
        }
      }
      
      if (!staffError && staffData) {
        console.log('Staff tablosunda kullanıcı ve şifre eşleşmesi bulundu:', staffData)
        
        // Rol kontrolü yap (daha esnek)
        if (staffData.role === userType || userType === 'admin' || !userType) {
          // 2. ADIM: Kullanıcı tablosunda kaydı kontrol et veya oluştur
          try {
            // Önce kullanıcının users tablosunda kaydı var mı kontrol et
            const { data: existingUser } = await supabase
              .from('users')
              .select('*')
              .eq('email', lowerEmail)
              .maybeSingle();
              
            if (!existingUser) {
              console.log('Kullanıcı users tablosunda bulunamadı, otomatik oluşturuluyor');
              // Kullanıcı yoksa oluştur
              const { error: createUserError } = await supabase
                .from('users')
                .insert({
                  email: lowerEmail,
                  password: password, // Açık metin şifre - güvenlik için ileride değiştirilmeli
                  restaurant_id: staffData.restaurant_id,
                  role: staffData.role,
                  full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
                  is_active: true
                });
                
              if (createUserError) {
                console.error('Users tablosuna kullanıcı oluşturma hatası:', createUserError);
              } else {
                console.log('Kullanıcı users tablosuna başarıyla eklendi');
              }
            } else {
              console.log('Kullanıcı users tablosunda bulundu:', existingUser);
            }
          } catch (userErr) {
            console.warn('Users tablosu işlemleri sırasında hata:', userErr);
          }
          
          // 3. ADIM: Auth ile giriş yap (başarısız olsa bile devam et)
          try {
            // Şifreyi güncelle
            await supabase.rpc('set_user_password', {
              user_email: lowerEmail,
              new_password: password
            })
            
            // Auth ile giriş yap
            await supabase.auth.signInWithPassword({
              email: lowerEmail,
              password
            })
          } catch (authErr) {
            console.warn('Auth giriş hatası, ancak devam ediyoruz:', authErr)
          }
          
          // 4. ADIM: Kullanıcı verilerini oluştur
          const userData: User = {
            id: staffData.id,
            restaurant_id: staffData.restaurant_id,
            email: staffData.email,
            role: staffData.role,
            full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
            is_active: staffData.is_active,
            created_at: staffData.created_at
          }
          
          // 5. ADIM: Restaurant ID'yi ve email'i localStorage'a kaydet
          localStorage.setItem('current_restaurant_id', staffData.restaurant_id)
          localStorage.setItem('user_email', staffData.email)
          
          // 6. ADIM: State'i güncelle
          set({
            user: userData,
            restaurant: restaurantData,
            isAuthenticated: true,
            loading: false
          })
          
          console.log('Giriş başarılı:', userData)
          return { user: userData, restaurant: restaurantData }
        } else {
          console.warn(`Kullanıcı ${staffData.role} rolüne sahip, ${userType} değil.`)
          throw new Error(`Bu hesap ${userType} rolüne sahip değil. Lütfen doğru rol seçimi yapınız.`)
        }
      }
      
      // Staff tablosunda kullanıcı bulunamadı, auth ile deneyelim
      console.log('Staff tablosunda kullanıcı bulunamadı, auth ile deneniyor')
      
      try {
        // Şifreyi güncelle
        await supabase.rpc('set_user_password', {
          user_email: lowerEmail,
          new_password: password
        })
        
        // Auth ile giriş yap
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: lowerEmail,
          password
        })
        
        if (authError) {
          throw authError
        }
        
        if (!authData?.user) {
          throw new Error('Kullanıcı bilgileri alınamadı')
        }
        
        // JWT'ye restaurant_id claim'i ekleyelim
        const { data: userData } = await supabase
          .from('users')
          .select('restaurant_id')
          .eq('email', lowerEmail)
          .single()
        
        if (userData?.restaurant_id) {
          // JWT'ye restaurant_id ekle
          await setRestaurantClaim(userData.restaurant_id)
        }
      } catch (err: any) {
        console.error('Auth giriş hatası:', err)
        throw new Error('Email adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol ediniz.')
      }
      
      // Son çare olarak RPC fonksiyonu ile giriş dene
      console.log('RPC ile giriş deneniyor')
      try {
        const { data: directLoginData, error: directLoginError } = await supabase.rpc('direct_staff_login', {
          staff_email: lowerEmail,
          staff_password: password
        })
        
        if (!directLoginError && directLoginData && directLoginData.length > 0) {
          console.log('RPC ile giriş başarılı!')
          
          const staffData = directLoginData[0]
          
          // Kullanıcı verilerini oluştur
          const userData: User = {
            id: staffData.id,
            restaurant_id: staffData.restaurant_id,
            email: staffData.email,
            role: staffData.role,
            full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
            is_active: staffData.is_active,
            created_at: staffData.created_at || new Date().toISOString()
          }
          
          // Restoran bilgilerini al
          const { data: restaurant, error: restaurantError } = await supabase
            .from('restaurants')
            .select('*')
            .eq('id', userData.restaurant_id)
            .single()
          
          if (restaurantError) {
            console.error('Restoran bilgileri alınamadı:', restaurantError)
            throw new Error('Restoran bilgileri bulunamadı')
          }
          
          // Restaurant ID'yi localStorage'a kaydet
          localStorage.setItem('current_restaurant_id', restaurant.id)
          
          set({
            user: userData,
            restaurant: restaurant,
            isAuthenticated: true,
            loading: false
          })
          
          console.log('RPC ile giriş başarılı:', userData)
          return { user: userData, restaurant: restaurant }
        }
      } catch (err: any) {
        console.error('RPC ile giriş hatası:', err)
      }
      
      // Hiçbir yöntem başarılı olmadı
      set({ loading: false })
      throw new Error('Email adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol ediniz.')
      
    } catch (error: any) {
      console.error('Login error:', error)
      set({
        user: null,
        restaurant: null,
        isAuthenticated: false,
        loading: false,
        error: error.message
      })
      throw error
    }
  },
  
  // Kayıt ol
  register: async (email: string, password: string, restaurantName: string, fullName: string, phone = '') => {
    try {
      set({ loading: true, error: null })
      
      // Önce localStorage'ı tamamen temizle
      console.log('Eski oturum bilgileri temizleniyor...')
      localStorage.removeItem('current_restaurant_id')
      localStorage.removeItem('user_email')
      localStorage.removeItem('supabase.auth.token')
      
      // Mevcut oturumu kapat
      try {
        await supabase.auth.signOut()
      } catch (e) {
        // Devam et
        console.log('Oturum kapatma sırasında hata:', e)
      }
      
      console.log('Kayıt işlemi başlatılıyor:', { email, restaurantName })
      
      // Email kontrolünü kaldırdık - Supabase auth'a bırakıyoruz
      
      // Önce restoran oluştur, sonra auth kaydı yap
      // Bu sıra önemli çünkü tetikleyiciler önce restorana ihtiyaç duyuyor
      
      console.log('Restoran oluşturuluyor...')
      
      // Önce email'in zaten kayıtlı olup olmadığını kontrol et
      console.log('Email kullanılabilirliği kontrol ediliyor:', email);
      const { data: existingRestaurants, error: checkError } = await supabase
        .from('restaurants')
        .select('id, name, email')
        .eq('email', email);
        
      if (!checkError && existingRestaurants && existingRestaurants.length > 0) {
        console.error('Bu email zaten kullanılıyor:', existingRestaurants);
        throw new Error('Bu email adresi zaten kullanımda. Lütfen farklı bir email adresi ile kayıt olun.');
      }
      
      // Restoran oluştur
      let restaurant;
      try {
        console.log('Yeni restoran oluşturuluyor:', restaurantName);
        
        // Güvenli kayıt için RPC kullan
        const { data: restaurantId, error: rpcError } = await supabase.rpc(
          'register_user_and_restaurant',
          {
            p_email: email,
            p_password: password,
            p_restaurant_name: restaurantName,
            p_full_name: fullName || restaurantName
          }
        );
        
        if (rpcError) {
          console.error('Restoran oluşturma hatası:', rpcError);
          throw rpcError;
        }
        
        if (!restaurantId) {
          throw new Error('Restoran ID oluşturulamadı');
        }
        
        console.log('Restoran başarıyla oluşturuldu, ID:', restaurantId);
        restaurant = { id: restaurantId, name: restaurantName, email: email };
      } catch (err) {
        console.error('Restoran oluşturma işlemi başarısız:', err);
        throw new Error('Yeni restoran kaydı yapılamadı. Lütfen tekrar deneyiniz.');
      }
      
      // Kullanıcı ve personel kayıtları RPC tarafından otomatik oluşturuldu
      console.log('Admin kullanıcısı ve personel otomatik oluşturuldu')
      
      // Şimdi auth kaydını yapalım
      try {
        console.log('Supabase auth kaydı yapılıyor:', email);
        const { error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName,
              restaurant_id: restaurant.id
            },
          }
        });
        
        if (authError) {
          console.error('Auth kayıt hatası:', authError);
          // Auth hatası olsa bile devam ediyoruz, kullanıcı daha sonra giriş yapabilir
        } else {
          console.log('Auth kaydı başarılı');
        }
      } catch (authErr) {
        console.error('Auth kayıt işlemi başarısız:', authErr);
        // Auth hatası olsa bile devam et, kullanıcı daha sonra giriş yapabilir
      }
      
      // Kullanıcı bilgileri RPC tarafından oluşturuldu
      
      // İlk 10 masayı otomatik oluştur
      // Not: Artık trigger ile otomatik oluşturulduğu için bu kodu kaldırabiliriz,
      // ancak geriye dönük uyumluluk için tutuyoruz
      try {
        console.log('Masalar oluşturuluyor...')
        const tables = Array.from({ length: 10 }, (_, i) => ({
          restaurant_id: restaurant.id,
          table_number: i + 1,
          name: `Masa ${i + 1}`,
          status: 'empty'
        }))
        
        const { error: tablesError } = await supabase
          .from('tables')
          .insert(tables)
        
        if (tablesError) {
          console.error('Masalar oluşturulurken hata:', tablesError)
          // Hata olsa bile devam et, trigger ile oluşturulmuş olabilir
        } else {
          console.log('Masalar başarıyla oluşturuldu')
        }
      } catch (tableErr) {
        console.error('Masa oluşturma işlemi başarısız:', tableErr)
        // Hata olsa bile devam et, trigger ile oluşturulmuş olabilir
      }
      
      // Yeni restoran ID'sini localStorage'a kaydet
      console.log('Yeni restoran ID localStorage\'a kaydediliyor:', restaurant.id);
      localStorage.setItem('current_restaurant_id', restaurant.id);
      localStorage.setItem('user_email', email);
      
      // Restaurant ID'yi JWT'ye ekle
      await setRestaurantContext(restaurant.id)
      
      // Auth header'larını ayarla
      setAuthHeaders(restaurant.id)
      
      console.log('Kayıt işlemi tamamlandı, yeni restoran ID:', restaurant.id);
      
      // Kullanıcı bilgilerini oluştur
      const user = {
        id: restaurant.id, // Geçici ID
        email: email,
        role: 'admin',
        full_name: fullName,
        restaurant_id: restaurant.id,
        is_active: true,
        created_at: new Date().toISOString()
      } as User
      
      set({
        user: user,
        restaurant: {
          id: restaurant.id,
          name: restaurantName,
          email: email,
          subscription_status: 'trial',
          created_at: new Date().toISOString(),
          max_tables: 10
        } as Restaurant,
        isAuthenticated: true,
        loading: false
      })
      
    } catch (error: any) {
      console.error('Registration error:', error)
      set({
        user: null,
        restaurant: null,
        isAuthenticated: false,
        loading: false,
        error: error.message
      })
      throw error
    }
  },
  
  // Çıkış yap
  logout: async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      set({
        user: null,
        restaurant: null,
        isAuthenticated: false,
        loading: false
      })
      
    } catch (error: any) {
      console.error('Logout error:', error)
      throw error
    }
  },
  
  // Oturum kontrolü
  checkSession: async () => {
    try {
      set({ loading: true })
      
      // localStorage'dan restaurant_id'yi ve email'i al
      const storedRestaurantId = localStorage.getItem('current_restaurant_id')
      const storedEmail = localStorage.getItem('user_email')
      
      console.log('checkSession - Stored values:', { storedRestaurantId, storedEmail })
      
      // 1. Auth oturumunu kontrol et
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError) throw sessionError
      
      // 2. Email adresi al (auth oturumundan veya localStorage'dan)
      const email = sessionData.session?.user?.email || storedEmail
      
      console.log('checkSession - Email:', email)
      
      if (!email && !storedRestaurantId) {
        console.log('Kullanıcı email adresi ve restaurant_id bulunamadı')
        set({
          user: null,
          restaurant: null,
          isAuthenticated: false,
          loading: false
        })
        return
      }
      
      // 3. Staff tablosundan kullanıcı bilgilerini al
      let staffData = null;
      let staffError = null;
      
      try {
        if (email) {
          // Email ile sorgu
          const { data: emailStaffData, error: emailStaffError } = await supabase
            .from('staff')
            .select('*')
            .eq('email', email.toLowerCase())
            .maybeSingle()
          
          if (!emailStaffError && emailStaffData) {
            // Email ile kullanıcı bulundu
            staffData = emailStaffData
            staffError = null
          } else if (storedRestaurantId) {
            // Restaurant ID ile sorgu
            const { data: restStaffData, error: restStaffError } = await supabase
              .from('staff')
              .select('*')
              .eq('restaurant_id', storedRestaurantId)
              .maybeSingle()
            
            staffData = restStaffData
            staffError = restStaffError
          } else {
            staffData = null
            staffError = emailStaffError
          }
        } else if (storedRestaurantId) {
          // Sadece restaurant ID ile sorgu
          const { data: restStaffData, error: restStaffError } = await supabase
            .from('staff')
            .select('*')
            .eq('restaurant_id', storedRestaurantId)
            .maybeSingle()
          
          staffData = restStaffData
          staffError = restStaffError
        } else {
          staffData = null
          staffError = { message: 'Email veya restaurant ID bulunamadı' } as any
        }
      } catch (err) {
        console.error('Staff sorgusu hatası:', err)
        staffData = null
        staffError = err as any
      }
      
      // Eğer personel bilgisi alındıysa, restaurant bilgisini ayrı bir sorgu ile al
      let restaurantData = null
      if (staffData && staffData.restaurant_id) {
        const { data: restData, error: restError } = await supabase
          .from('restaurants')
          .select('*')
          .eq('id', staffData.restaurant_id)
          .single()
          
        if (!restError && restData) {
          restaurantData = restData
        } else {
          console.error('Restaurant bilgisi alınamadı:', restError)
        }
      }
      
      if (!staffError && staffData) {
        console.log('Staff tablosunda kullanıcı bulundu:', staffData)
        
        const userData: User = {
          id: staffData.id,
          restaurant_id: staffData.restaurant_id,
          email: staffData.email,
          role: staffData.role,
          full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
          is_active: staffData.is_active,
          created_at: staffData.created_at
        }
        
        // Restaurant ID'yi localStorage'a kaydet
        localStorage.setItem('current_restaurant_id', staffData.restaurant_id)
        
        set({
          user: userData,
          restaurant: restaurantData,
          isAuthenticated: true,
          loading: false
        })
        
        console.log('Oturum başarıyla doğrulandı:', userData)
        return
      }
      
      console.log('Kullanıcı bulunamadı, oturum sonlandırılıyor')
      
      // Oturumu sonlandır
      localStorage.removeItem('current_restaurant_id')
      localStorage.removeItem('user_email')
      await supabase.auth.signOut()
      
      set({
        user: null,
        restaurant: null,
        isAuthenticated: false,
        loading: false
      })
      
    } catch (error: any) {
      console.error('Session check error:', error)
      set({
        user: null,
        restaurant: null,
        isAuthenticated: false,
        loading: false
      })
    }
  },
  
  // Abonelik kontrolü
  isSubscriptionValid: () => {
    const { restaurant } = get()
    
    if (!restaurant) return false
    
    // Trial süresi kontrolü
    if (restaurant.subscription_status === 'trial') {
      if (!restaurant.trial_end_date) return true
      
      const trialEndDate = new Date(restaurant.trial_end_date)
      const now = new Date()
      
      return trialEndDate > now
    }
    
    // Diğer abonelik durumları
    return restaurant.subscription_status === 'active'
  },
  
  // Abonelik durumunu gerçek zamanlı kontrol et
  checkSubscriptionRealtime: async () => {
    const { restaurant } = get()
    
    if (!restaurant?.id) return false
    
    try {
      // Veritabanından güncel restoran bilgisini al
      const { data, error } = await supabase
        .from('restaurants')
        .select('subscription_status, trial_end_date, subscription_end')
        .eq('id', restaurant.id)
        .single()
      
      if (error) {
        console.error('Abonelik durumu kontrol edilirken hata:', error)
        return false
      }
      
      if (!data) return false
      
      // Restoran nesnesini güncelle
      const currentState = get()
      if (currentState.restaurant) {
        set({
          ...currentState,
          restaurant: {
            ...currentState.restaurant,
            subscription_status: data.subscription_status,
            trial_end_date: data.trial_end_date,
            subscription_end: data.subscription_end
          }
        })
      }
      
      // Abonelik durumunu kontrol et
      if (data.subscription_status === 'trial') {
        if (!data.trial_end_date) return true
        
        const trialEndDate = new Date(data.trial_end_date)
        const now = new Date()
        
        return trialEndDate > now
      }
      
      return data.subscription_status === 'active'
    } catch (error) {
      console.error('Abonelik kontrolü sırasında hata:', error)
      return false
    }
  },
  
  // Kalan deneme süresi gün sayısını hesapla
  getRemainingTrialDays: () => {
    const { restaurant } = get()
    
    if (!restaurant || !restaurant.trial_end_date) return 0
    
    const trialEndDate = new Date(restaurant.trial_end_date)
    const now = new Date()
    
    // Tarihler arasındaki farkı milisaniye cinsinden hesapla
    const diffTime = trialEndDate.getTime() - now.getTime()
    
    // Milisaniyeyi güne çevir ve yukarı yuvarla
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    return diffDays > 0 ? diffDays : 0
  },
  
  // Masa limitini kontrol et
  canAddMoreTables: () => {
    const { restaurant } = get()
    
    if (!restaurant) return false
    
    // Ödeme yapmış kullanıcılar için sınırsız masa
    if (restaurant.subscription_status === 'active') return true
    
    // Deneme süresi için 10 masa limiti
    return false // TablesSection içinde mevcut masa sayısı kontrol edilecek
  }
}))