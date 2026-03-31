import { useState, useEffect, createContext } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { LogOut } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { 
  LayoutGrid, 
  Users, 
  ShoppingBag, 
  Table as TableIcon, 
  BarChart3,
  Clock,
  CreditCard,
  Calendar,
  TrendingUp,
  Award
} from 'lucide-react'

// Bileşenler
import { UsersSection } from '../components/admin/UsersSection'
import { ProductsSection } from '../components/admin/ProductsSection'
import { TablesSection } from '../components/admin/TablesSection'
import { ReportsSection } from '../pages/ReportsSection'

// İstatistik güncelleme context'i
export const StatsContext = createContext<{
  refreshStats: () => void;
}>({
  refreshStats: () => {}
});

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const navigate = useNavigate()
  const { restaurant, logout } = useAuthStore()
  
  // İstatistikleri yenileme fonksiyonu
  const refreshStats = () => {
    if (restaurant?.id) {
      const restaurantId = restaurant.id || localStorage.getItem('current_restaurant_id')
      if (restaurantId) {
        loadStats(restaurantId)
      }
    }
  }
  
  // Abonelik durumunu kontrol et
  const isSubscriptionValid = () => {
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
  }

  // Menü öğeleri
  const menuItems = [
    { id: 'dashboard', icon: LayoutGrid, label: 'Dashboard' },
    { id: 'users', icon: Users, label: 'Personel' },
    { id: 'products', icon: ShoppingBag, label: 'Ürünler' },
    { id: 'tables', icon: TableIcon, label: 'Masalar' },
    { id: 'reports', icon: BarChart3, label: 'Raporlar' },
  ]

  // Dashboard kartları için state
  const [stats, setStats] = useState({
    tables: 0,
    staff: 0,
    products: 0,
    orders: 0,
    payments: 0,
    daily: 0,
    remainingDays: 0
  })
  
  // Kalan deneme günü hesaplama
  const calculateRemainingDays = () => {
    if (!restaurant?.trial_end_date) return 0
    
    const trialEndDate = new Date(restaurant.trial_end_date)
    const now = new Date()
    const diffTime = trialEndDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    return diffDays > 0 ? diffDays : 0
  }
  
  // Veritabanından istatistikleri çek
  useEffect(() => {
    if (restaurant?.id) {
      const restaurantId = restaurant.id || localStorage.getItem('current_restaurant_id')
      if (restaurantId) {
        loadStats(restaurantId)
        
        // Her 30 saniyede bir istatistikleri güncelle
        const statsInterval = setInterval(() => {
          console.log('İstatistikler periyodik olarak güncelleniyor...');
          loadStats(restaurantId);
        }, 30000);
        
        return () => clearInterval(statsInterval);
      }
    }
  }, [restaurant?.id])
  
  // İstatistikleri yükle
  const loadStats = async (restaurantId: string) => {
    try {
      console.log('AdminDashboard - İstatistikler yükleniyor, restaurant_id:', restaurantId);
      
      let stats = {
        tables: 0,
        staff: 0,
        products: 0,
        orders: 0,
        payments: 0,
        daily: 0,
        remainingDays: 0
      };
      
      try {
        // Masa sayısı - RPC fonksiyonu kullanarak
        const { data: tablesData, error: tablesError } = await supabase
          .rpc('get_tables_count', { 
            rest_id: restaurantId 
          })
        
        if (!tablesError && tablesData !== null) {
          stats.tables = tablesData;
          console.log('AdminDashboard - Masa verileri başarıyla çekildi:', tablesData);
        } else {
          // Fallback sorgu - doğrudan tablodan
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('tables')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            // Benzersiz ID'leri sayarak tekrarları önle
            const uniqueIds = new Set(fallbackData.map(item => item.id));
            stats.tables = uniqueIds.size;
            console.log('AdminDashboard - Masa verileri (fallback) başarıyla çekildi:', uniqueIds.size);
          } else {
            console.error('AdminDashboard - Masa verileri çekilirken hata:', tablesError, fallbackError);
          }
        }
      } catch (tableErr) {
        console.error('AdminDashboard - Masa verileri çekilirken istisna:', tableErr);
      }
      
      try {
        // Personel sayısı - RPC fonksiyonu kullanarak
        const { data: staffData, error: staffError } = await supabase
          .rpc('get_staff_count', { 
            rest_id: restaurantId 
          })
        
        if (!staffError && staffData !== null) {
          stats.staff = staffData;
          console.log('AdminDashboard - Personel verileri başarıyla çekildi:', staffData);
        } else {
          // Fallback sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('staff')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            // Benzersiz ID'leri sayarak tekrarları önle
            const uniqueIds = new Set(fallbackData.map(item => item.id));
            stats.staff = uniqueIds.size;
            console.log('AdminDashboard - Personel verileri (fallback) başarıyla çekildi:', uniqueIds.size);
          } else {
            console.error('AdminDashboard - Personel verileri çekilirken hata:', staffError, fallbackError);
          }
        }
      } catch (staffErr) {
        console.error('AdminDashboard - Personel verileri çekilirken istisna:', staffErr);
      }
      
      try {
        // Ürün sayısı - RPC fonksiyonu kullanarak
        const { data: productsData, error: productsError } = await supabase
          .rpc('get_products_count', { 
            rest_id: restaurantId 
          })
        
        if (!productsError && productsData !== null) {
          stats.products = productsData;
          console.log('AdminDashboard - Ürün verileri başarıyla çekildi:', productsData);
        } else {
          // Fallback sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('products')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            stats.products = fallbackData.length;
            console.log('AdminDashboard - Ürün verileri (fallback) başarıyla çekildi:', fallbackData.length);
          } else {
            console.error('AdminDashboard - Ürün verileri çekilirken hata:', productsError, fallbackError);
          }
        }
      } catch (productsErr) {
        console.error('AdminDashboard - Ürün verileri çekilirken istisna:', productsErr);
      }
      
      try {
        // Aktif sipariş sayısı - RPC fonksiyonu kullanarak
        const { data: ordersData, error: ordersError } = await supabase
          .rpc('get_active_orders_count', { 
            rest_id: restaurantId 
          })
        
        if (!ordersError && ordersData !== null) {
          stats.orders = ordersData;
          console.log('AdminDashboard - Sipariş verileri başarıyla çekildi:', ordersData);
        } else {
          // Fallback sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('orders')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .in('status', ['pending', 'ready', 'served'])
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            stats.orders = fallbackData.length;
            console.log('AdminDashboard - Sipariş verileri (fallback) başarıyla çekildi:', fallbackData.length);
          } else {
            console.error('AdminDashboard - Sipariş verileri çekilirken hata:', ordersError, fallbackError);
          }
        }
      } catch (ordersErr) {
        console.error('AdminDashboard - Sipariş verileri çekilirken istisna:', ordersErr);
      }
      
      try {
        // Toplam ödemeler - RPC fonksiyonu kullanarak
        const { data: paymentsData, error: paymentsError } = await supabase
          .rpc('get_total_payments', { 
            rest_id: restaurantId 
          })
        
        if (!paymentsError && paymentsData !== null) {
          stats.payments = paymentsData;
          console.log('AdminDashboard - Toplam ödeme verileri başarıyla çekildi:', paymentsData);
        } else {
          // Fallback sorgu - doğrudan payments tablosundan sorgula
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('payments')
            .select('*')  // Tüm alanları seç, debug için
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          console.log('Ödeme verileri (ham):', fallbackData);
          
          if (!fallbackError && fallbackData) {
            // Tüm ödemeleri topla, status kontrolü olmadan (debug için)
            const totalPayments = fallbackData.reduce((sum, item) => {
              const amount = typeof item.amount === 'string' ? parseFloat(item.amount) : (item.amount || 0);
              console.log(`Ödeme: ${item.id}, Tutar: ${amount}, Status: ${item.status}`);
              return sum + amount;
            }, 0);
            
            stats.payments = totalPayments;
            console.log('AdminDashboard - Ödeme verileri (fallback) başarıyla çekildi:', fallbackData.length, 'Toplam:', totalPayments);
          } else {
            console.error('AdminDashboard - Ödeme verileri çekilirken hata:', paymentsError, fallbackError);
          }
        }
      } catch (paymentsErr) {
        console.error('AdminDashboard - Ödeme verileri çekilirken istisna:', paymentsErr);
      }
      
      try {
        // Günlük satış - RPC fonksiyonu kullanarak
        const { data: dailyData, error: dailyError } = await supabase
          .rpc('get_daily_payments', { 
            rest_id: restaurantId 
          })
        
        if (!dailyError && dailyData !== null) {
          stats.daily = dailyData;
          console.log('AdminDashboard - Günlük satış verileri başarıyla çekildi:', dailyData);
        } else {
          // Fallback sorgu - bugünün tarihini alarak filtreleme yap
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const todayISOString = today.toISOString();
          
          console.log('Bugünün tarihi:', todayISOString);
          
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('payments')
            .select('*')  // Tüm alanları seç, debug için
            .eq('restaurant_id', restaurantId)
            .gte('created_at', todayISOString)
            .limit(100)
            
          console.log('Günlük ödeme verileri (ham):', fallbackData);
          
          if (!fallbackError && fallbackData) {
            // Bugünün ödemelerini topla
            const dailySales = fallbackData.reduce((sum, item) => {
              const amount = typeof item.amount === 'string' ? parseFloat(item.amount) : (item.amount || 0);
              const createdAt = new Date(item.created_at);
              console.log(`Günlük ödeme: ${item.id}, Tarih: ${createdAt.toLocaleString()}, Tutar: ${amount}`);
              return sum + amount;
            }, 0);
            
            stats.daily = dailySales;
            console.log('AdminDashboard - Günlük satış verileri (fallback) başarıyla çekildi:', fallbackData.length, 'Toplam:', dailySales);
          } else {
            console.error('AdminDashboard - Günlük satış verileri çekilirken hata:', dailyError, fallbackError);
          }
        }
      } catch (dailyErr) {
        console.error('AdminDashboard - Günlük satış verileri çekilirken istisna:', dailyErr);
      }
      
      // Kalan gün sayısını ekle
      const remainingDays = calculateRemainingDays()
      stats.remainingDays = remainingDays
      
      // İstatistikleri güncelle
      setStats(stats)
      
    } catch (err) {
      console.error('İstatistikler yüklenirken hata:', err)
    }
  }
  
  // Dashboard kartları
  const dashboardCards = [
    { id: 'tables', icon: TableIcon, color: 'bg-blue-500', label: 'Masalar', value: stats.tables.toString(), link: 'tables' },
    { id: 'staff', icon: Users, color: 'bg-purple-500', label: 'Personel', value: stats.staff.toString(), link: 'users' },
    { id: 'products', icon: ShoppingBag, color: 'bg-red-500', label: 'Ürünler', value: stats.products.toString(), link: 'products' },
    { id: 'orders', icon: Clock, color: 'bg-orange-500', label: 'Bekleyen Siparişler', value: stats.orders.toString(), link: 'reports' },
    { id: 'payments', icon: CreditCard, color: 'bg-amber-500', label: 'Ödemeler', value: `₺${stats.payments}`, link: 'reports' },
    { id: 'daily', icon: Calendar, color: 'bg-green-500', label: 'Günlük Satış', value: `₺${stats.daily}`, link: 'reports' },
    { id: 'trends', icon: TrendingUp, color: 'bg-teal-500', label: 'Satış Trendi', value: stats.daily > 0 ? '+' + (stats.daily > stats.payments * 0.1 ? '10' : '5') + '%' : '+0%', link: 'reports' },
    { id: 'top', icon: Award, color: 'bg-cyan-500', label: 'En Çok Satan', value: stats.products > 0 ? 'Porsiyon Köfte' : '-', link: 'reports' },
    // Kalan gün sayısı kartı
    { id: 'trial', icon: Calendar, color: 'bg-indigo-500', label: 'Deneme Süresi', value: restaurant?.subscription_status === 'trial' ? `${stats.remainingDays} Gün` : 'Aktif', link: '' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white pb-32 md:pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-900/80 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-3">
            {/* Geri butonu */}
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full bg-slate-700/50 hover:bg-slate-700/80 text-white transition-colors"
              aria-label="Geri Git"
              title="Geri Git"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
            
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <span className="font-bold text-lg">
                {restaurant?.name?.substring(0, 2).toLowerCase() || 'tr'}
              </span>
            </div>
            <div>
              <h1 className="font-semibold text-lg">{restaurant?.name || 'Restoran'}</h1>
              <div className="text-xs text-slate-400">Yönetici Paneli</div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Abonelik durumu */}
                          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
              isSubscriptionValid() ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            }`}>
              {isSubscriptionValid() ? 'Aktif Abonelik' : 'Abonelik Gerekli'}
            </div>
            
            {/* Çıkış butonu */}
            <button
              onClick={async () => {
                await logout()
                navigate('/login')
              }}
              className="p-2 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors"
              aria-label="Çıkış Yap"
              title="Çıkış Yap"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobil Menü */}
      <div className="md:hidden overflow-x-auto scrollbar-hide px-4 py-3 border-b border-white/10">
        <div className="flex space-x-2 min-w-max">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-full transition-all ${
                activeTab === item.id
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'bg-white/5 hover:bg-white/10 text-white/70'
              }`}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Sidebar ve İçerik */}
      <div className="flex">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex md:flex-col md:w-64 p-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === item.id
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'bg-white/5 hover:bg-white/10 text-white/70'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Ana İçerik */}
        <main className="flex-1 p-4">
          {/* Dashboard */}
          {activeTab === 'dashboard' && (
            <motion.div 
              {...fadeIn}
              className="space-y-6"
            >
              {/* Abonelik Bilgisi */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm border border-white/10">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                  <div className="mb-4 md:mb-0">
                    <div className="flex items-center space-x-2">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
                        <span className="font-bold text-lg">
                          {restaurant?.name?.substring(0, 2).toLowerCase() || 'tr'}
                        </span>
                      </div>
                      <div>
                        <h2 className="font-semibold">{restaurant?.name}</h2>
                        <p className="text-sm text-slate-400">Yönetici: {restaurant?.email}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col md:items-end">
                    <div className="flex items-center space-x-2">
                      <div className={`h-4 w-4 rounded-full ${isSubscriptionValid() ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className={isSubscriptionValid() ? 'text-green-400' : 'text-red-400'}>
                        {isSubscriptionValid() ? 'Abonelik Aktif' : 'Abonelik Gerekli'}
                      </span>
                    </div>
                    {isSubscriptionValid() && (
                      <p className="text-sm text-slate-400 mt-1">
                        {restaurant?.subscription_status === 'trial' 
                          ? `${stats.remainingDays} Gün Kaldı` 
                          : 'Aktif Abonelik'}
                      </p>
                    )}
                  </div>
                </div>
                
                {!isSubscriptionValid() && (
                  <div className="mt-4 flex justify-end">
                    <button className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-700 rounded-lg text-white font-medium">
                      Abonelik Satın Al
                    </button>
                  </div>
                )}
              </div>
              
              {/* İstatistikler */}
              <div>
                <h2 className="text-xl font-semibold mb-4">Genel Bakış</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {dashboardCards.map((card) => (
                    <motion.div
                      key={card.id}
                      whileHover={{ scale: 1.02 }}
                      className="p-4 rounded-2xl bg-slate-800/50 backdrop-blur-sm border border-white/10 cursor-pointer"
                      onClick={() => setActiveTab(card.link)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm text-slate-400">{card.label}</p>
                          <p className="text-2xl font-semibold mt-1">{card.value}</p>
                        </div>
                        <div className={`h-10 w-10 rounded-xl ${card.color} flex items-center justify-center`}>
                          <card.icon size={20} className="text-white" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
              
              {/* Son Aktiviteler */}
              <div>
                <h2 className="text-xl font-semibold mb-4">Son Aktiviteler</h2>
                <div className="rounded-2xl bg-slate-800/50 backdrop-blur-sm border border-white/10 overflow-hidden">
                  <div className="p-4 border-b border-white/10">
                    <p className="text-sm text-slate-400">Bugün</p>
                  </div>
                  
                  <div className="divide-y divide-white/10">
                    <div className="p-4 flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <Users size={16} className="text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">Personel sayısı: <span className="font-medium">{stats.staff}</span></p>
                        <p className="text-xs text-slate-400">Aktif personel</p>
                      </div>
                    </div>
                    <div className="p-4 flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                        <ShoppingBag size={16} className="text-amber-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">Ürün sayısı: <span className="font-medium">{stats.products}</span></p>
                        <p className="text-xs text-slate-400">Menüdeki ürünler</p>
                      </div>
                    </div>
                    <div className="p-4 flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Clock size={16} className="text-green-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">Aktif siparişler: <span className="font-medium">{stats.orders}</span></p>
                        <p className="text-xs text-slate-400">Bekleyen siparişler</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Diğer Sekmeler */}
          <StatsContext.Provider value={{ refreshStats }}>
            {activeTab === 'users' && <UsersSection />}
            {activeTab === 'products' && <ProductsSection />}
            {activeTab === 'tables' && <TablesSection />}
            {activeTab === 'reports' && <ReportsSection />}
          </StatsContext.Provider>
        </main>
      </div>
      
      {/* Mobil Alt Menü - Z-Index ile Yükseltilmiş */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-md border-t border-white/10 px-2 py-2 z-40">
        <div className="grid grid-cols-5 gap-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center py-2"
            >
              <div className={`p-2 rounded-xl shadow-lg ${
                activeTab === item.id
                ? 'bg-gradient-to-r from-blue-500 to-purple-500'
                : 'bg-slate-800/80 border border-white/10'
              }`}>
                <item.icon size={20} className="text-white" />
              </div>
              <span className="text-xs mt-1 font-medium text-white/90">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}