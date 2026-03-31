import { createClient } from '@supabase/supabase-js'

// Sabit değerler
const supabaseUrl = 'https://kqbmcbpzojkcmbgjflsi.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxYm1jYnB6b2prY21iZ2pmbHNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MTIzOTMsImV4cCI6MjA3MTk4ODM5M30.mc3K97HycaVTqaxKYSncE381HY9N13pubXlOeOXU-5s'

// Gelişmiş yapılandırmayla client oluştur
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storageKey: 'restoran-adisyon-auth',
    flowType: 'pkce',
  },
  global: {
    // Tüm isteklerde hata ayıklama için
    headers: {
      'x-client-info': 'restoran-adisyon-app',
      'x-app-version': '1.0.0',
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  },
  db: {
    schema: 'public'
  },
  realtime: {
    params: {
      eventsPerSecond: 40
    }
  }
})

// Bank transfer tablosunu dinleme kanalını kur
const channel = supabase
  .channel('bank_transfers_channel')
  .on('postgres_changes', {
    event: '*', // insert, update, delete
    schema: 'public',
    table: 'bank_transfer_payments'
  }, (payload) => {
    console.log('Bank transfer değişikliği:', payload)
    // Burada gerekli işlemleri yapabilirsiniz
  })
  .subscribe()

// Restaurant ID'yi ayarla ve tüm Supabase isteklerinde kullan
export const setRestaurantContext = async (restaurantId: string) => {
  try {
    console.log('Restaurant context set:', restaurantId)
    
    // Restaurant ID'yi localStorage'a kaydet
    localStorage.setItem('current_restaurant_id', restaurantId)
    sessionStorage.setItem('current_restaurant_id', restaurantId)
    
    // Supabase auth oturumunu yenile
    const { data, error } = await supabase.auth.refreshSession()
    if (error) {
      console.error('Session refresh error:', error)
      return false
    }
    
    // Header'ları güncelle
    supabase.realtime.setAuth(data.session?.access_token || null)
    
    return true
  } catch (err) {
    console.error('setRestaurantContext error:', err)
    return false
  }
}

// Supabase'e her istekte restaurant_id'yi ekle - gelişmiş versiyon
export const setAuthHeaders = async (restaurantId: string | null) => {
  if (!restaurantId) {
    console.warn('Restaurant ID not provided to setAuthHeaders')
    return false
  }
  
  try {
    // Hem localStorage hem de sessionStorage'da sakla
    localStorage.setItem('current_restaurant_id', restaurantId)
    sessionStorage.setItem('current_restaurant_id', restaurantId)
    
    console.log('Restaurant ID set in storage:', restaurantId)
    
    // Supabase oturumunu yenile
    const { data, error } = await supabase.auth.refreshSession()
    if (error) {
      console.error('Auth refresh error:', error)
      return false
    }
    
    // Realtime ve functions için auth token'ı ayarla
    if (data.session?.access_token) {
      supabase.realtime.setAuth(data.session.access_token)
      supabase.functions.setAuth(data.session.access_token)
    }
    
    return true
  } catch (err) {
    console.error('setAuthHeaders error:', err)
    return false
  }
}

// Mevcut restaurant ID'yi al
export const getCurrentRestaurantId = (): string | null => {
  return localStorage.getItem('current_restaurant_id') || 
         sessionStorage.getItem('current_restaurant_id')
}

// JWT'ye restaurant_id ekleyen fonksiyon
export const setRestaurantClaim = async (restaurantId: string) => {
  try {
    // Token yenileyip custom claim koyalım
    const { data, error } = await supabase.auth.refreshSession();
    if (error) {
      console.error('Session refresh error:', error);
      return false;
    }
    
    // Supabase-Fonksiyon yoluyla claim ekle
    const { error: claimError } = await supabase.rpc('set_claim', {
      claim: 'restaurant_id',
      value: restaurantId
    });
    
    if (claimError) {
      console.error('Claim set error:', claimError);
      return false;
    }
    
    return true;
  } catch (err) {
    console.error('setRestaurantClaim error:', err);
    return false;
  }
}