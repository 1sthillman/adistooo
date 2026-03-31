import { useState, useEffect } from 'react'
import { startOrderCleanupScheduler } from '../utils/orderCleanup'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { LogOut } from 'lucide-react'
// Bildirim butonu kullanılmıyor, çünkü Android'de sorun çıkarabilir
import { 
  Users, 
  ChefHat, 
  CreditCard, 
  Settings, 
  BarChart3, 
  UserPlus,
  Clock,
  Coffee,
  Table as TableIcon,
  CalendarClock
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import type { Restaurant } from '../stores/authStore'

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

interface DashboardCardProps {
  title: string
  description: string
  icon: React.ReactNode
  color: string
  onClick: () => void
}

const DashboardCard = ({ title, description, icon, color, onClick }: DashboardCardProps) => (
  <motion.div
    whileHover={{ scale: 1.03 }}
    whileTap={{ scale: 0.98 }}
    className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden cursor-pointer"
    onClick={onClick}
  >
    <div className="p-6">
      <div className={`h-14 w-14 ${color} rounded-xl flex items-center justify-center mb-4`}>
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-slate-400 text-sm">{description}</p>
    </div>
  </motion.div>
)

export function Dashboard() {
  const navigate = useNavigate()
  const { user, restaurant, logout } = useAuthStore()
  const [stats, setStats] = useState({
    tables: 0,
    staff: 0,
    products: 0,
    orders: 0,
    topProduct: 'Veri yok'
  })
  
  // Veritabanından gerçek verileri çek ve sipariş temizleme zamanlamasını başlat
  useEffect(() => {
    const restaurantId = restaurant?.id || localStorage.getItem('current_restaurant_id')
    if (restaurantId) {
      loadStats(restaurantId)
      
      // 24 saat öncesinden eski siparişleri temizleyen zamanlama sistemini başlat
      const cleanupScheduler = startOrderCleanupScheduler(restaurantId)
      
      // Component unmount olduğunda zamanlama sistemini durdur
      return () => cleanupScheduler()
    }
  }, [restaurant?.id])
  
  // İstatistikleri yükle
  const loadStats = async (restaurantId: string) => {
    try {
      console.log('İstatistikler yükleniyor, restaurant_id:', restaurantId);
      
      let stats = {
        tables: 0,
        staff: 0,
        products: 0,
        orders: 0,
        topProduct: 'Veri yok'
      };
      
      try {
      // Doğrudan masa tablosundan sayım yap
      const { data: tablesData, error: tablesError } = await supabase
        .from('tables')
        .select('id', { count: 'exact', head: false })
        .eq('restaurant_id', restaurantId)
        
        if (!tablesError && tablesData !== null) {
          stats.tables = tablesData.length || 0;
          console.log('Masa verileri başarıyla çekildi:', tablesData.length || 0);
        } else {
          // Fallback - doğrudan tablodan sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('tables')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            // Benzersiz ID'leri sayarak tekrarları önle
            const uniqueIds = new Set(fallbackData.map(item => item.id));
            stats.tables = uniqueIds.size;
            console.log('Masa verileri (fallback) başarıyla çekildi:', uniqueIds.size);
          } else {
            console.error('Masa verileri çekilirken hata:', tablesError, fallbackError);
          }
        }
      } catch (tableErr) {
        console.error('Masa verileri çekilirken istisna:', tableErr);
      }
      
      // Personel sayısı - Doğrudan tablodan sayım
      try {
        const { data: staffData, error: staffError } = await supabase
          .from('staff')
          .select('id', { count: 'exact', head: false })
          .eq('restaurant_id', restaurantId)
        
        if (!staffError && staffData !== null) {
          stats.staff = staffData.length || 0;
          console.log('Personel verileri başarıyla çekildi:', staffData.length || 0);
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
            console.log('Personel verileri (fallback) başarıyla çekildi:', uniqueIds.size);
          } else {
            console.error('Personel verileri çekilirken hata:', staffError, fallbackError);
          }
        }
      } catch (staffErr) {
        console.error('Personel verileri çekilirken istisna:', staffErr);
      }
      
      // Ürün sayısı - Doğrudan tablodan sayım
      try {
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('id', { count: 'exact', head: false })
          .eq('restaurant_id', restaurantId)
        
        if (!productsError && productsData !== null) {
          stats.products = productsData.length || 0;
          console.log('Ürün verileri başarıyla çekildi:', productsData.length || 0);
        } else {
          // Fallback sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('products')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            stats.products = fallbackData.length;
            console.log('Ürün verileri (fallback) başarıyla çekildi:', fallbackData.length);
          } else {
            console.error('Ürün verileri çekilirken hata:', productsError, fallbackError);
          }
        }
      } catch (productsErr) {
        console.error('Ürün verileri çekilirken istisna:', productsErr);
      }
      
      // Aktif sipariş sayısı - Doğrudan tablodan sayım
      try {
        const { data: ordersData, error: ordersError } = await supabase
          .from('orders')
          .select('id', { count: 'exact', head: false })
          .eq('restaurant_id', restaurantId)
          .in('status', ['pending', 'preparing', 'ready'])
        
        if (!ordersError && ordersData !== null) {
          stats.orders = ordersData.length || 0;
          console.log('Sipariş verileri başarıyla çekildi:', ordersData.length || 0);
        } else {
          // Fallback sorgu
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('orders')
            .select('id')
            .eq('restaurant_id', restaurantId)
            .in('status', ['pending', 'preparing', 'ready'])
            .limit(100)
            
          if (!fallbackError && fallbackData) {
            stats.orders = fallbackData.length;
            console.log('Sipariş verileri (fallback) başarıyla çekildi:', fallbackData.length);
          } else {
            console.error('Sipariş verileri çekilirken hata:', ordersError, fallbackError);
          }
        }
      } catch (ordersErr) {
        console.error('Sipariş verileri çekilirken istisna:', ordersErr);
      }
      
      // En çok satan ürünü bul - ReportsSection.tsx ile birebir aynı yöntem
      try {
        console.log('En çok satan ürün verileri yükleniyor (birebir raporlar metodu), restaurant_id:', restaurantId);
        
        // Son 30 gün içindeki tamamlanmış siparişleri al
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const startDateStr = thirtyDaysAgo.toISOString();
        const endDateStr = new Date().toISOString();
        
        // Siparişleri al
        const { data: ordersData, error: ordersError } = await supabase
          .from('orders')
          .select('id')
          .eq('restaurant_id', restaurantId)
          .in('status', ['paid', 'completed'])
          .gte('created_at', startDateStr)
          .lte('created_at', endDateStr);
        
        if (ordersError) {
          console.error('Dashboard - Sipariş verileri alınırken hata:', ordersError);
          return;
        }
        
        console.log(`Dashboard - Son 30 gün için ${ordersData?.length || 0} tamamlanmış sipariş bulundu`);
        
        // Sipariş yoksa devam etme
        if (!ordersData || ordersData.length === 0) {
          console.log('Tamamlanmış sipariş bulunamadı');
          return;
        }
        
        // Ürünleri sipariş öğelerinden çek - ReportsSection.tsx ile aynı sorgu
        const { data: orderItemsData, error: orderItemsError } = await supabase
          .from('order_items')
          .select('product_id, product_name, quantity, price')
          .eq('restaurant_id', restaurantId)
          .in('order_id', ordersData.map(o => o.id) || []);
        
        if (orderItemsError) {
          console.error('Dashboard - Sipariş öğeleri alınırken hata:', orderItemsError);
          return;
        }
        
        console.log(`Dashboard - ${orderItemsData?.length || 0} sipariş öğesi bulundu`);
        
        // Ürün verilerini grupla ve say - ReportsSection.tsx ile birebir aynı kod
        const productCounts: Record<string, number> = {};
        const productAmounts: Record<string, number> = {};
        
        if (orderItemsData?.length) {
          orderItemsData.forEach(item => {
            if (item.product_name) {
              if (!productCounts[item.product_name]) {
                productCounts[item.product_name] = 0;
                productAmounts[item.product_name] = 0;
              }
              productCounts[item.product_name] += item.quantity || 0;
              productAmounts[item.product_name] += (item.quantity || 0) * (parseFloat(item.price) || 0);
            }
          });
          
          // En çok satanlara göre sırala - ReportsSection.tsx ile birebir aynı kod
          const topProductsList = Object.keys(productCounts)
            .filter(name => name !== 'Porsiyon Köfte' && name !== 'Test Garson') // Gerçek olmayan ürünleri filtrele
            .map(name => ({
              name,
              count: productCounts[name],
              amount: productAmounts[name]
            })).sort((a, b) => b.count - a.count);
          
          const topProduct = topProductsList.length > 0 ? topProductsList[0].name : 'Veri yok';
          
          stats.topProduct = topProduct;
          console.log('En çok satan ürün (raporlar metodu):', topProduct);
        } else {
          console.log('Sipariş öğesi bulunamadı');
        }
      } catch (topProductErr) {
        console.error('En çok satan ürün verisi çekilirken hata:', topProductErr);
      }
      
      // İstatistikleri güncelle
      setStats(stats)
      
    } catch (err) {
      console.error('İstatistikler yüklenirken hata:', err)
    }
  }

  const isAdmin = user?.role === 'admin'

  const dashboardCards = [
    {
      id: 'admin',
      title: 'Yönetici Paneli',
      description: 'Personel, ürün, masa ve rapor yönetimi',
      icon: <Settings size={24} className="text-white" />,
      color: 'bg-gradient-to-br from-purple-500 to-indigo-600',
      onClick: () => navigate('/admin'),
      role: 'admin'
    },
    {
      id: 'waiter',
      title: 'Garson Paneli',
      description: 'Masa ve sipariş yönetimi',
      icon: <UserPlus size={24} className="text-white" />,
      color: 'bg-gradient-to-br from-blue-500 to-cyan-600',
      onClick: () => navigate('/waiter'),
      role: ['admin', 'waiter']
    },
    {
      id: 'kitchen',
      title: 'Mutfak Paneli',
      description: 'Sipariş takibi ve hazırlama',
      icon: <ChefHat size={24} className="text-white" />,
      color: 'bg-gradient-to-br from-orange-500 to-amber-600',
      onClick: () => navigate('/kitchen'),
      role: ['admin', 'kitchen']
    },
    {
      id: 'cashier',
      title: 'Kasa Paneli',
      description: 'Ödeme ve hesap işlemleri',
      icon: <CreditCard size={24} className="text-white" />,
      color: 'bg-gradient-to-br from-green-500 to-emerald-600',
      onClick: () => navigate('/cashier'),
      role: ['admin', 'cashier']
    },
  ]

  // Kullanıcının rolüne göre erişebileceği panelleri filtrele
  const accessiblePanels = dashboardCards.filter(card => {
    if (Array.isArray(card.role)) {
      return card.role.includes(user?.role || '')
    }
    return card.role === user?.role
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 pb-32 md:pb-24">
      <motion.div {...fadeIn} className="max-w-7xl mx-auto">
        {/* Hoş Geldiniz Başlığı ve Çıkış Butonu */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Hoş Geldiniz, {user?.full_name || 'Kullanıcı'}!
            </h1>
            <p className="text-slate-400">
              {restaurant?.name || 'Restoran'} yönetim paneline hoş geldiniz.
            </p>
            
            {/* Abonelik Bilgisi */}
            {restaurant && (
              <div className="mt-3 p-3 bg-slate-800/70 border border-white/10 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-slate-400">Abonelik Paketi:</span>
                    <span className="ml-2 font-medium text-white">
                      {restaurant.subscription_package === 'monthly' ? 'Aylık Paket' : 
                       restaurant.subscription_package === 'yearly' ? 'Yıllık Paket' : 
                       'Standart Paket'}
                    </span>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    restaurant.subscription_status === 'active' ? 'bg-green-500/20 text-green-400' : 
                    restaurant.subscription_status === 'expired' ? 'bg-red-500/20 text-red-400' : 
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {restaurant.subscription_status === 'active' ? 'Aktif' : 
                     restaurant.subscription_status === 'expired' ? 'Süresi Dolmuş' : 
                     'Deneme'}
                  </div>
                </div>
                
                {restaurant.subscription_end && (
                  <div className="mt-2 text-sm">
                    <span className="text-slate-400">Bitiş Tarihi:</span>
                    <span className="ml-2 text-white">
                      {new Date(restaurant.subscription_end).toLocaleDateString('tr-TR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      {(() => {
                        const endDate = new Date(restaurant.subscription_end);
                        const today = new Date();
                        const diffTime = endDate.getTime() - today.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return diffDays > 0 ? `(${diffDays} gün kaldı)` : '(Süresi doldu)';
                      })()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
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
        
        {/* Bildirim izni butonu Android sorunları nedeniyle kaldırıldı */}

        {/* İstatistik Kartları */}
        {isAdmin && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">Genel Bakış</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-slate-400 text-sm">Toplam Masa</p>
                    <p className="text-2xl font-semibold mt-1">{stats.tables}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <TableIcon size={20} className="text-blue-400" />
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-slate-400 text-sm">Personel</p>
                    <p className="text-2xl font-semibold mt-1">{stats.staff}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Users size={20} className="text-purple-400" />
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-slate-400 text-sm">Ürünler</p>
                    <p className="text-2xl font-semibold mt-1">{stats.products}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <Coffee size={20} className="text-amber-400" />
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-slate-400 text-sm">Aktif Siparişler</p>
                    <p className="text-2xl font-semibold mt-1">{stats.orders}</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                    <Clock size={20} className="text-green-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Panel Erişim Kartları */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Hızlı Erişim</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {accessiblePanels.map(card => (
              <DashboardCard
                key={card.id}
                title={card.title}
                description={card.description}
                icon={card.icon}
                color={card.color}
                onClick={card.onClick}
              />
            ))}
          </div>
        </div>

        {/* Aktivite Özeti */}
        {isAdmin && (
          <div className="mt-10">
            <h2 className="text-xl font-semibold mb-4">Son Aktiviteler</h2>
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/10">
                <div className="flex items-center space-x-2">
                  <CalendarClock size={18} className="text-slate-400" />
                  <p className="text-slate-400">Bugün</p>
                </div>
              </div>
              
              <div className="divide-y divide-white/5">
                <div className="p-4 flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <Users size={16} className="text-blue-400" />
                  </div>
                  <div>
                    <p>Personel sayısı: <span className="font-medium">{stats.staff}</span></p>
                    <p className="text-xs text-slate-400">Aktif personel</p>
                  </div>
                </div>
                
                <div className="p-4 flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Coffee size={16} className="text-green-400" />
                  </div>
                  <div>
                    <p>Toplam ürün: <span className="font-medium">{stats.products}</span></p>
                    <p className="text-xs text-slate-400">Menüdeki ürünler</p>
                  </div>
                </div>
                
                <div className="p-4 flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Coffee size={16} className="text-amber-400" />
                  </div>
                  <div>
                    <p>En çok satan: <span className="font-medium">{stats.topProduct}</span></p>
                    <p className="text-xs text-slate-400">Son 30 gün</p>
                  </div>
                </div>
                
                <div className="p-4 flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <BarChart3 size={16} className="text-purple-400" />
                  </div>
                  <div>
                    <p>Aktif siparişler: <span className="font-medium">{stats.orders}</span></p>
                    <p className="text-xs text-slate-400">Bekleyen siparişler</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
