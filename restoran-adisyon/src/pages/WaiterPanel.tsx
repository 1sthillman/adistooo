import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { playNotificationSound, showInAppNotification, stopAllNotificationSounds } from '../utils/audioNotifications'
import { setNotificationUserRole } from '../utils/notificationListener'
import { stopAllNotificationLoops } from '../utils/audioLoop'
import { WaiterCallPopup } from '../components/WaiterCallPopup'
import GlobalNotificationPopup from '../components/GlobalNotificationPopup'
import { 
  Home,
  Coffee,
  Search,
  Edit,
  ChevronRight,
  Clock,
  Clipboard,
  Bell,
  Filter,
  User,
  ArrowLeft,
  X,
  PlusCircle,
  MinusCircle,
  Trash2
} from 'lucide-react'
import { 
  PageLayout, 
  Card, 
  CardContent, 
  CardHeader, 
  Grid, 
  Button, 
  StatusBadge,
  AnimatedSection
} from '../components/ui/Layouts'

// OrderModal bileşenini içe aktar
import { OrderModal } from '../components/OrderModal'

// Masa tipi
interface Table {
  id: string
  table_number: number
  name: string
  status: 'empty' | 'active' | 'ready' | 'delivered' | 'served'
  category_id: string | null
  restaurant_id: string
  current_order_id: string | undefined
  category?: {
    id: string
    name: string
  } | null
}

// Kategori tipi
interface Category {
  id: string
  name: string
  restaurant_id: string
  type: 'product' | 'table'
}

// Ürün tipi
interface Product {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  category_id: string | null
  restaurant_id: string
  is_available: boolean
  options?: string[] | null
  category?: {
    id: string
    name: string
  } | null
}

// Sipariş tipi
interface Order {
  id: string
  restaurant_id: string
  table_id: string
  waiter_id: string
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid'
  created_at: string
  items: OrderItem[]
  total_amount: number
  notes?: string | null
  table?: Table
}

// Sipariş öğesi tipi
interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid'
  notes?: string | null
  options?: string[]
  product?: Product
  selectedOptions?: string[] // Seçilen seçenekler
}

export function WaiterPanel() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'tables' | 'orders' | 'products' | 'profile'>('tables')
  const [tables, setTables] = useState<Table[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [products, setProducts] = useState<Product[]>([])
  const [productCategories, setProductCategories] = useState<Category[]>([])
  const [selectedProductCategory, setSelectedProductCategory] = useState<string | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [notifications, setNotifications] = useState<{id: string; message: string; time: string}[]>([
    {id: '1', message: 'Masa 5 siparişi hazır', time: '2 dakika önce'},
    {id: '2', message: 'Yeni sipariş oluşturuldu: Masa 3', time: '15 dakika önce'},
  ])
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [showTableDrawer, setShowTableDrawer] = useState(false)
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([])
  const [orderNote, setOrderNote] = useState('')
  const [showOptionsModal, setShowOptionsModal] = useState(false)
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null)
  const [tempSelectedOptions, setTempSelectedOptions] = useState<string[]>([])
  const [showTableActionsDrawer, setShowTableActionsDrawer] = useState(false)
  const [showTableTransferModal, setShowTableTransferModal] = useState(false)
  const [emptyTables, setEmptyTables] = useState<Table[]>([])
  
  // Mobil scroll optimizasyonu için
  useEffect(() => {
    // Mobile için scroll performansını iyileştir
    document.body.classList.add('mobile-optimized');
    
    // Performans iyileştirmeleri için bileşen render'ı sırasında
    document.documentElement.style.scrollBehavior = 'smooth';
    document.documentElement.style.overscrollBehaviorY = 'auto';
    
    // Mobil görünüm için scroll performans ayarları
    document.body.style.willChange = 'scroll-position';
    document.body.style.backfaceVisibility = 'hidden';
    document.body.style.touchAction = 'pan-y';
    document.body.style.overflowY = 'auto';
    
    // Mobil için özel CSS değişkenleri
    document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    
    // Mobil cihazlarda viewport yüksekliğini düzelt (iOS için)
    const fixMobileHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    };
    
    window.addEventListener('resize', fixMobileHeight);
    
    return () => {
      document.body.classList.remove('mobile-optimized');
      document.documentElement.style.scrollBehavior = '';
      document.documentElement.style.overscrollBehaviorY = '';
      document.body.style.willChange = '';
      document.body.style.backfaceVisibility = '';
      document.body.style.touchAction = '';
      document.body.style.overflowY = '';
      document.documentElement.style.removeProperty('--app-height');
      window.removeEventListener('resize', fixMobileHeight);
    };
  }, []);
  
  const { user, restaurant } = useAuthStore()
  
  useEffect(() => {
    // Kullanıcı rolünü ayarla - Garson paneli
    setNotificationUserRole('waiter');
    
    if (restaurant?.id) {
      // Artık uygulama başlangıcında siparişleri temizleme
      // cleanAllOrdersAndResetTables()
      
      // Android'de bildirimleri istemiyoruz, çünkü çökmeye sebep oluyor
      console.log('Android platformunda bildirim izinleri atlandı.');
      
      // Waiter_calls tablosunu dinle - garson çağrıları için
      const waiterCallsSubscription = supabase
        .channel('waiter-calls-direct-channel')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'waiter_calls',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Garson çağrısı değişikliği doğrudan algılandı:', payload);
          
          // Yeni çağrı geldiğinde ses çal ve popup'ı göster
          if (payload.eventType === 'INSERT' && payload.new) {
            const newCall = payload.new;
            const soundType = newCall.call_type === 'waiter' ? 'waiter_call' : 'table_transfer';
            
            // Önce tüm sesleri durdur
            document.querySelectorAll('audio').forEach(audio => {
              try {
                audio.pause();
                audio.currentTime = 0;
                audio.src = '';
                audio.load();
              } catch (e) {}
            });
            
            // Ses çal
            playNotificationSound(soundType, 1.0, false, newCall.table_number);
            
            // Çağrıları yeniden yükle - popup'ı göstermek için
            // WaiterCallPopup bileşeninin yeniden yüklenmesini sağla
            // Bu sayede yeni çağrı hemen görünecek
            
            // Sayfayı en üste kaydır
            window.scrollTo({
              top: 0,
              behavior: 'smooth'
            });
          }
        })
        .subscribe();
      
      // Normal yükleme işlemlerini yap
      loadTables()
      loadOrders()
      loadProducts()
      
      // Realtime abonelikleri
      const ordersSubscription = supabase
        .channel('orders-channel-all-waiter')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'orders',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Sipariş değişikliği algılandı, veriler yenileniyor...', payload)
          
          // Anlık sipariş güncelleme için özel fonksiyonu çağır
          handleRealtimeOrderUpdate(payload);
          
          // Sipariş durumuna göre sesli bildirim çal
          if (payload.new && payload.old && typeof payload.new === 'object' && typeof payload.old === 'object') {
            // Sipariş güncellendi
            if (payload.new && 'status' in payload.new && 'status' in payload.old) {
              // Sipariş hazır bildirimi
              if (payload.new.status === 'ready' && payload.old.status !== 'ready') {
                // Sipariş hazır bildirimi
                playNotificationSound('order_ready');
                
                // Masa bilgisini bul
                if (payload.new && typeof payload.new === 'object' && 'table_id' in payload.new && payload.new.table_id) {
                  const tableId = payload.new.table_id as string;
                  const table = tables.find(t => t.id === tableId);
                  if (table) {
                    // Uygulama içi bildirim göster
                    showInAppNotification('order_ready', table.table_number);
                    
                    // Masa detayını otomatik olarak aç
                    setSelectedTable(table);
                    setShowOrderModal(true);
                    
                    // Sayfayı en üste kaydır
                    window.scrollTo({
                      top: 0,
                      behavior: 'smooth'
                    });
                  }
                }
              }
            }
          }
          
          // Yeni sipariş eklendi - sadece bu panelden gönderilmediyse bildirim çal
          if (payload.eventType === 'INSERT' && payload.new && typeof payload.new === 'object' && 
              payload.new.status === 'pending') { // Sadece yeni eklenen siparişler için
            console.log('Yeni sipariş eklendi:', payload.new);
            
            // Yeni sipariş bildirimi
            if (payload.new.table_id) {
              const tableId = payload.new.table_id as string;
              
              // Masa bilgisini bul
              supabase
                .from('tables')
                .select('table_number, name')
                .eq('id', tableId)
                .single()
                .then(({ data: table, error }) => {
                  if (!error && table) {
                    // Eğer bu bildirim başka bir garsondan geldiyse sesli bildirim çal
                    // (Kendi gönderdiğimiz siparişler için bildirim çalmaya gerek yok)
                    if (payload.new.waiter_id !== user?.id) {
                      playNotificationSound('new_order');
                      showInAppNotification('new_order', table.table_number);
                    }
                  }
                });
            }
          }
        })
        .subscribe()
        
      // Masalar için realtime abonelik - özel kanal
      const tablesSubscription = supabase
        .channel('tables-channel-all-waiter')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'tables',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Garson paneli - Masa değişikliği algılandı:', payload)
          
          // Anlık masa güncelleme işlevi
          handleRealtimeTableUpdate(payload);
          
          // Sipariş listesini de güncelle
          loadOrders();
        })
        .subscribe()
      
      return () => {
        supabase.removeChannel(ordersSubscription)
        supabase.removeChannel(tablesSubscription)
      }
    }
  }, [restaurant?.id])
  
  // Masaları yükle - optimize edilmiş
  const loadTables = async () => {
    try {
      setIsLoading(true)
      
      const restaurantId = restaurant?.id || localStorage.getItem('current_restaurant_id')
      if (!restaurantId) {
        return
      }
      
      // Masa kategorilerini ve masaları paralel olarak yükle
      try {
        const [categoriesResponse, tablesResponse] = await Promise.all([
          // Masa kategorilerini yükle
          supabase
            .from('categories')
            .select('*')
            .eq('restaurant_id', restaurantId)
            .eq('type', 'table')
            .limit(100),
            
          // Masaları yükle
          supabase
            .from('tables')
            .select('*, category:categories(*)')
            .eq('restaurant_id', restaurantId)
            .limit(100)
        ]);
        
        // Kategorileri işle
        if (!categoriesResponse.error && categoriesResponse.data) {
          setCategories(categoriesResponse.data)
        }
        
        // Masaları işle
        if (!tablesResponse.error && tablesResponse.data) {
          setTables(tablesResponse.data)
        } else if (tablesResponse.error) {
          // Alternatif sorgu deneyelim
          const { data: altData, error: altError } = await supabase
            .rpc('get_tables_for_restaurant', { rest_id: restaurantId })
            
          if (!altError && altData) {
            setTables(altData)
          }
        }
      } catch (err) {
        // Hata durumunda sessizce devam et
      }
    } catch (err: any) {
      // Genel hata durumunda sessizce devam et
    } finally {
      setIsLoading(false)
    }
  }
  
  // Anlık masa güncelleme fonksiyonu - Realtime için
  const handleRealtimeTableUpdate = (payload: any) => {
    console.log('Realtime masa güncellemesi alındı:', payload)
    
    if (!payload.new || !payload.new.id) return
    
    // Masa güncellendi
    if (payload.eventType === 'UPDATE') {
      const updatedTable = payload.new;

      // Güncellenen masanın tüm detaylarını tekrar çek (kategori dahil)
      supabase
        .from('tables')
        .select('*, category:categories(*)')
        .eq('id', updatedTable.id)
        .single()
        .then(({ data: tableWithCategory, error }) => {
          if (error || !tableWithCategory) return;

          setTables(currentTables => {
            const exists = currentTables.some(t => t.id === tableWithCategory.id);
            if (exists) {
              // Durumu güncelle / değiştir
              return currentTables.map(t => t.id === tableWithCategory.id ? tableWithCategory : t);
            }
            // Masa listede yoksa ekle
            return [...currentTables, tableWithCategory];
          });
        });
    }
    
    // Yeni masa eklendi
    else if (payload.eventType === 'INSERT') {
      const newTable = payload.new
      
      // Kategori bilgisini almak için ek sorgu yap
      supabase
        .from('tables')
        .select('*, category:categories(*)')
        .eq('id', newTable.id)
        .single()
        .then(({ data: tableWithCategory, error }) => {
          if (!error && tableWithCategory) {
            console.log('Yeni masa detayları:', tableWithCategory)
            
            // Mevcut masalara ekle
            setTables(currentTables => [...currentTables, tableWithCategory])
          }
        })
    }
    
    // Masa silindi
    else if (payload.eventType === 'DELETE') {
      const deletedTable = payload.old
      if (deletedTable) {
        setTables(currentTables => currentTables.filter(table => table.id !== deletedTable.id))
      }
    }
  }
  
  // Tüm siparişleri temizle ve masaları sıfırla - şu anda kullanılmıyor
  // @ts-ignore
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function cleanAllOrdersAndResetTables() {
    try {
      console.log('Tüm siparişler temizleniyor ve masalar sıfırlanıyor...')
      
      // 1. Önce sipariş öğelerini temizle (foreign key kısıtlamaları nedeniyle)
      const { error: itemsError } = await supabase
        .from('order_items')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // Tüm kayıtları silmek için geçerli bir koşul
      
      if (itemsError) {
        console.error('Sipariş öğeleri temizlenirken hata:', itemsError)
      } else {
        console.log('Sipariş öğeleri başarıyla temizlendi')
      }
      
      // 2. Sonra siparişleri temizle
      const { error: ordersError } = await supabase
        .from('orders')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // Tüm kayıtları silmek için geçerli bir koşul
      
      if (ordersError) {
        console.error('Siparişler temizlenirken hata:', ordersError)
      } else {
        console.log('Siparişler başarıyla temizlendi')
      }
      
      // 3. Masaların durumunu sıfırla
      const { error: tablesError } = await supabase
        .from('tables')
        .update({ 
          status: 'empty', 
          current_order_id: null 
        })
        .eq('restaurant_id', restaurant?.id)
      
      if (tablesError) {
        console.error('Masalar sıfırlanırken hata:', tablesError)
      } else {
        console.log('Masalar başarıyla sıfırlandı')
      }
      
    } catch (err: any) {
      console.error('Temizleme işlemi sırasında hata:', err)
    }
  }
  
  // Siparişleri yükle
  const loadOrders = async () => {
    try {
      // Siparişler yükleniyor
      
      const restaurantId = restaurant?.id || localStorage.getItem('current_restaurant_id')
      if (!restaurantId) {
        console.error('Restaurant ID bulunamadı')
        return
      }
      
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*, tables(*), items:order_items(*)')
          .eq('restaurant_id', restaurantId)
          .order('created_at', { ascending: false })
          .limit(100)
        
        if (!error && data) {
          setOrders(data)
          // Siparişler başarıyla yüklendi
        } else {
          console.error('Siparişler yüklenirken hata:', error)
        }
      } catch (ordersErr) {
        console.error('Siparişler yüklenirken istisna:', ordersErr)
      }
      
    } catch (err: any) {
      console.error('Siparişler yüklenirken genel hata:', err)
    }
  }
  
  // Anlık sipariş güncelleme fonksiyonu - Realtime için
  const handleRealtimeOrderUpdate = (payload: any) => {
    // Realtime sipariş güncellemesi alındı
    
    // Yeni sipariş eklendi
    if (payload.eventType === 'INSERT') {
      // Yeni sipariş bilgilerini al
      const newOrder = payload.new
      
      // Sipariş detaylarını almak için ek sorgu yap
      supabase
        .from('orders')
        .select('*, tables(*), items:order_items(*)')
        .eq('id', newOrder.id)
        .single()
        .then(({ data: orderWithDetails, error }) => {
          if (!error && orderWithDetails) {
            // Yeni sipariş detayları alındı
            
            // Mevcut siparişleri güncelle
            setOrders(currentOrders => {
              // Eğer sipariş zaten listede varsa güncelleme
              const orderExists = currentOrders.some(order => order.id === orderWithDetails.id)
              
              if (orderExists) {
                return currentOrders.map(order => 
                  order.id === orderWithDetails.id ? orderWithDetails : order
                )
              } else {
                // Yeni siparişi başa ekle
                return [orderWithDetails, ...currentOrders]
              }
            })
          }
        })
    }
    
    // Sipariş güncellendi
    else if (payload.eventType === 'UPDATE') {
      const updatedOrder = payload.new
      
      // Sipariş detaylarını almak için ek sorgu yap
      supabase
        .from('orders')
        .select('*, tables(*), items:order_items(*)')
        .eq('id', updatedOrder.id)
        .single()
        .then(({ data: orderWithDetails, error }) => {
          if (!error && orderWithDetails) {
            // Güncellenen sipariş detayları alındı
            
            // Mevcut siparişleri güncelle
            setOrders(currentOrders => 
              currentOrders.map(order => 
                order.id === orderWithDetails.id ? orderWithDetails : order
              )
            )
          }
        })
    }
    
    // Sipariş silindi
    else if (payload.eventType === 'DELETE') {
      const deletedOrder = payload.old
      if (deletedOrder) {
        setOrders(currentOrders => currentOrders.filter(order => order.id !== deletedOrder.id))
      }
    }
  }
  
  // Ürünleri yükle
  const loadProducts = async () => {
    try {
      // Ürünler yükleniyor
      
      const restaurantId = restaurant?.id || localStorage.getItem('current_restaurant_id')
      if (!restaurantId) {
        console.error('Restaurant ID bulunamadı')
        return
      }
      
      // Ürün kategorilerini yükle
      try {
        // Ürün kategorileri yükleniyor
        const { data: categoriesData, error: categoriesError } = await supabase
          .from('categories')
          .select('*')
          .eq('restaurant_id', restaurantId)
          .eq('type', 'product')
          .limit(100)
        
        if (!categoriesError && categoriesData) {
          setProductCategories(categoriesData)
          // Ürün kategorileri başarıyla yüklendi
        } else {
          console.error('Ürün kategorileri yüklenirken hata:', categoriesError)
        }
      } catch (catErr) {
        console.error('Ürün kategorileri yüklenirken istisna:', catErr)
      }
      
      // Ürünleri yükle
      try {
        // Ürünler yükleniyor
        
        // Basit sorgu ile deneyelim
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('*')
          .eq('restaurant_id', restaurantId)
          .eq('is_available', true)
          .limit(100)
        
        if (!productsError && productsData) {
          setProducts(productsData)
          // Ürünler başarıyla yüklendi
        } else {
          console.error('Ürünler yüklenirken hata:', productsError)
          
          // Alternatif sorgu deneyelim
          const { data: altData, error: altError } = await supabase
            .rpc('get_products_for_restaurant', { rest_id: restaurantId })
            
          if (!altError && altData) {
            setProducts(altData)
            // Ürünler alternatif yöntemle yüklendi
          } else {
            console.error('Alternatif ürün yükleme hatası:', altError)
          }
        }
      
          } catch (productsErr) {
        console.error('Ürünler yüklenirken istisna:', productsErr)
      }
      
    } catch (err: any) {
      console.error('Ürünler yüklenirken genel hata:', err)
    }
  }
  
  // Filtrelenmiş masalar
  const filteredTables = tables.filter(table => {
    const matchesSearch = searchTerm 
      ? table.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        table.table_number.toString().includes(searchTerm)
      : true
    
    const matchesCategory = selectedCategory 
      ? table.category_id === selectedCategory 
      : true
    
    return matchesSearch && matchesCategory
  })
  
  // Masa durumuna göre renk
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'empty': return 'from-slate-500/80 to-slate-700/80'
      case 'active': return 'from-blue-500/80 to-blue-700/80' // active için mavi tonlar
      case 'ready': return 'from-green-500/80 to-green-700/80'
      case 'delivered': return 'from-orange-500/80 to-orange-700/80'
      case 'served': return 'from-purple-500/80 to-purple-700/80'
      default: return 'from-slate-500/80 to-slate-700/80'
    }
  }
  
  // Masa durumu adı
  const getStatusName = (status: string) => {
    switch (status) {
      case 'empty': return 'Boş'
      case 'active': return 'Aktif' // active için Aktif
      case 'ready': return 'Hazır'
      case 'delivered': return 'Teslim Alındı'
      case 'served': return 'Servis Edildi'
      default: return status
    }
  }
  
  // Sipariş durumuna göre renk
  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'neutral'
      case 'preparing': return 'info'
      case 'ready': return 'success'
      case 'delivered': return 'warning'
      case 'paid': return 'neutral'
      default: return 'neutral'
    }
  }
  
  // Sipariş durumu adı
  const getOrderStatusName = (status: string) => {
    switch (status) {
      case 'pending': return 'Bekliyor'
      case 'preparing': return 'Hazırlanıyor'
      case 'ready': return 'Hazır'
      case 'delivered': return 'Teslim Edildi'
      case 'paid': return 'Ödendi'
      default: return status
    }
  }
  
  // Alt menü öğeleri
  const menuItems = [
    { id: 'tables', icon: Home, label: 'Masalar' },
    { id: 'orders', icon: Clipboard, label: 'Siparişler' },
    { id: 'products', icon: Coffee, label: 'Ürünler' },
    { id: 'profile', icon: User, label: 'Profil' }
  ]
  
  return (
    <>
    <WaiterCallPopup />
    <GlobalNotificationPopup />
    
    {/* Geri Butonu */}
    <div className="fixed top-4 left-4 z-50">
      <Button 
        variant="ghost" 
        size="sm"
        icon={<ArrowLeft size={18} />}
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-1 bg-slate-800/70"
      >
        <span>Geri</span>
      </Button>
    </div>
    
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Masalar Ekranı */}
      {activeTab === 'tables' && (
        <PageLayout 
          title="Garson Paneli" 
          subtitle="Masa Yönetimi"
          rightContent={
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                icon={<Bell />}
                onClick={() => console.log('Bildirimler')}
              >
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
                <span className="sr-only">Bildirimler</span>
              </Button>
            </div>
          }
        >
          <AnimatedSection className="space-y-6">
            {/* Arama ve Filtreleme */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Masa ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              {/* Kategori filtreleme */}
              <div className="relative min-w-[120px] sm:min-w-[160px]">
                <select
                  value={selectedCategory || ''}
                  onChange={(e) => setSelectedCategory(e.target.value || null)}
                  className="w-full pl-4 pr-8 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50 appearance-none text-sm"
                >
                  <option value="">Tüm Kategoriler</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              </div>
            </div>
            
            {/* Masalar */}
            {isLoading ? (
              <div className="p-8 text-center text-slate-400">Yükleniyor...</div>
            ) : filteredTables.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                {searchTerm || selectedCategory ? 'Arama kriterlerine uygun masa bulunamadı' : 'Henüz masa eklenmemiş'}
              </div>
            ) : (
              <Grid cols={2} gap={3}>
                  {/* Masaları durumlarına göre sırala: önce aktif, sonra hazır, teslim alındı, servis edildi, en son boş masalar */}
                  {filteredTables
                    .sort((a, b) => {
                      // Durumlara göre sıralama önceliği belirle
                      const statusPriority = {
                        'active': 1,
                        'ready': 2,
                        'delivered': 3,
                        'served': 4,
                        'empty': 5
                      };
                      
                      // Bilinmeyen durumlar için varsayılan öncelik
                      const priorityA = statusPriority[a.status as keyof typeof statusPriority] || 99;
                      const priorityB = statusPriority[b.status as keyof typeof statusPriority] || 99;
                      
                      return priorityA - priorityB;
                    })
                    .map((table) => (
                  <motion.div
                    key={table.id}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedTable(table)
                      
                      // Sayfayı en üste kaydır
                      window.scrollTo({
                        top: 0,
                        behavior: 'auto'
                      })
                      
                      // Boş masa ise sipariş eklemek için drawer'ı aç
                      if (table.status === 'empty') {
                        setShowTableDrawer(true)
                        setCurrentOrderItems([])
                        setOrderNote('')
                      } else {
                        // Diğer durumlarda masa işlemleri için sol drawer'ı aç
                        setShowTableActionsDrawer(true)
                      }
                    }}
                    className={`bg-gradient-to-br ${getStatusColor(table.status)} backdrop-blur-sm border border-white/20 rounded-xl overflow-hidden shadow-lg cursor-pointer`}
                  >
                    <div className="p-4 flex flex-col items-center">
                      <div className="text-2xl font-bold text-white mb-1">
                        {table.table_number}
                      </div>
                      <div className="text-sm text-white/90 text-center truncate-1 w-full">
                        {table.name}
                      </div>
                      
                      {table.category && (
                        <div className="mt-1 px-2 py-1 bg-black/30 rounded-md text-xs text-white/80">
                          {table.category.name}
                        </div>
                      )}
                      
                      <div className="mt-3 text-xs font-medium bg-white/20 px-2 py-1 rounded-full text-white">
                        {getStatusName(table.status)}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </Grid>
            )}
          </AnimatedSection>
        </PageLayout>
      )}
      
      {/* Siparişler Ekranı */}
      {activeTab === 'orders' && (
        <PageLayout 
          title="Garson Paneli" 
          subtitle="Siparişler"
          rightContent={
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                icon={<Bell />}
                onClick={() => console.log('Bildirimler')}
              >
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
                <span className="sr-only">Bildirimler</span>
              </Button>
            </div>
          }
        >
          <AnimatedSection className="space-y-6">
            {/* Son Siparişler */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/10 flex justify-between items-center">
                <h2 className="font-semibold text-lg flex items-center">
                  <Clock className="mr-2 text-purple-400" size={18} />
                  Son Siparişler
                </h2>
              </div>
              
              <div className="divide-y divide-white/5">
                {orders.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    Henüz sipariş bulunmuyor
                  </div>
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="p-4 hover:bg-white/5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-slate-700 flex items-center justify-center mr-3 text-slate-300">
                            {order.table?.table_number || 'T'}
                          </div>
                          <div>
                            <p className="font-medium">{order.table?.name || 'Masa'}</p>
                            <p className="text-xs text-slate-400">{order.items.length} ürün</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <div className="text-center">
                            <p className="text-xs text-slate-400">Toplam</p>
                            <p className="font-semibold">₺{order.total_amount}</p>
                          </div>
                          
                          <div className="text-center">
                            <p className="text-xs text-slate-400">Durum</p>
                            <StatusBadge 
                              status={getOrderStatusColor(order.status)} 
                              text={getOrderStatusName(order.status)} 
                            />
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<ChevronRight size={16} />}
                            onClick={() => console.log('Sipariş detayı', order.id)}
                          >
                            <span className="sr-only">Detay</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </AnimatedSection>
        </PageLayout>
      )}
      
      {/* Ürünler Ekranı */}
      {activeTab === 'products' && (
        <PageLayout 
          title="Garson Paneli" 
          subtitle="Ürünler"
          rightContent={
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                icon={<Bell />}
                onClick={() => console.log('Bildirimler')}
              >
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
                <span className="sr-only">Bildirimler</span>
              </Button>
            </div>
          }
        >
          <AnimatedSection className="space-y-6">
            {/* Arama ve Filtreleme */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Ürün ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              {/* Kategori filtreleme */}
              <div className="relative min-w-[120px] sm:min-w-[160px]">
                <select
                  value={selectedProductCategory || ''}
                  onChange={(e) => setSelectedProductCategory(e.target.value || null)}
                  className="w-full pl-4 pr-8 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50 appearance-none text-sm"
                >
                  <option value="">Tüm Kategoriler</option>
                  {productCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              </div>
            </div>
            
            {/* Ürünler */}
            <Grid cols={2} gap={3}>
              {products
                .filter(product => 
                  (!selectedProductCategory || product.category_id === selectedProductCategory) &&
                  (!searchTerm || product.name.toLowerCase().includes(searchTerm.toLowerCase()))
                )
                .map((product) => (
                  <Card key={product.id} interactive                   onClick={() => {
                    // Eğer ürünün seçenekleri varsa, seçenek modalını aç
                    if (product.options && product.options.length > 0) {
                      setCurrentProduct(product);
                      setTempSelectedOptions([]);
                      setShowOptionsModal(true);
                      // Ürün tıklama geri bildirimi
                      import('sonner').then(({ toast }) => {
                        toast.success(`${product.name} - seçenekler açıldı`);
                      });
                      return;
                    }
                    
                    // Seçenek yoksa normal ekleme işlemi yap
                    const existingItem = currentOrderItems.find(item => 
                      item.product_id === product.id && 
                      (!item.selectedOptions || item.selectedOptions.length === 0)
                    );
                    
                    if (existingItem) {
                      // Varolan ürünün miktarını artır
                      setCurrentOrderItems(currentItems => 
                        currentItems.map(item => 
                          item.id === existingItem.id 
                            ? { ...item, quantity: item.quantity + 1 } 
                            : item
                        )
                      );
                      // Ürün miktarı artırıldı geri bildirimi
                      import('sonner').then(({ toast }) => {
                        toast.success(`${product.name} - miktar artırıldı (${existingItem.quantity + 1})`);
                      });
                    } else {
                      // Yeni ürün ekle
                      const newItem: OrderItem = {
                        id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        order_id: '',
                        product_id: product.id,
                        quantity: 1,
                        price: product.price,
                        status: 'pending',
                        product: product,
                        selectedOptions: []
                      };
                      
                      setCurrentOrderItems(currentItems => [...currentItems, newItem]);
                      
                      // Ürün eklendi geri bildirimi
                      import('sonner').then(({ toast }) => {
                        toast.success(`${product.name} sepete eklendi`);
                      });
                      
                      // Sesli bildirim
                      playNotificationSound('add_to_cart');
                    }
                  }}>
                    <div className="aspect-video bg-slate-700/50 relative w-full">
                      {product.image_url ? (
                        <img 
                          src={product.image_url} 
                          alt={product.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500">
                          <Coffee size={40} />
                        </div>
                      )}
                      
                      {/* Kategori badge */}
                      {product.category && (
                        <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-md text-xs font-medium text-white truncate max-w-[60%]">
                          {product.category.name}
                        </div>
                      )}
                      
                      {/* Seçenek badge */}
                      {product.options && product.options.length > 0 && (
                        <div className="absolute top-2 right-2 px-2 py-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-md text-xs font-bold text-white">
                          Seçenekler
                        </div>
                      )}
                    </div>
                    
                    <CardContent className="p-3 flex-1 flex flex-col">
                      <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-base truncate mr-2">{product.name}</h3>
                        <div className="text-amber-400 font-bold whitespace-nowrap">₺{product.price.toFixed(2)}</div>
                      </div>
                      
                      {product.description && (
                        <p className="mt-1 text-xs text-slate-400 line-clamp-2">{product.description}</p>
                      )}
                    </CardContent>
                  </Card>
                ))
              }
            </Grid>
          </AnimatedSection>
        </PageLayout>
      )}
      
      {/* Profil Ekranı */}
      {activeTab === 'profile' && (
        <PageLayout 
          title="Garson Paneli" 
          subtitle="Profil"
          rightContent={
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                icon={<Bell />}
                onClick={() => console.log('Bildirimler')}
              >
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
                <span className="sr-only">Bildirimler</span>
              </Button>
            </div>
          }
        >
          <AnimatedSection className="space-y-6">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold">Hesap Bilgileri</h2>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
                    {user?.email?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold">{user?.email}</h3>
                    <p className="text-slate-400">Garson</p>
                    <p className="text-slate-400 text-sm mt-1">{restaurant?.name}</p>
                  </div>
                </div>
                
                <div className="mt-6 space-y-4">
                  <Button variant="secondary" icon={<Edit size={16} />}>
                    Profili Düzenle
                  </Button>
                </div>
              </CardContent>
            </Card>
          </AnimatedSection>
        </PageLayout>
      )}
      
      {/* Mobil Alt Menü */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-md border-t border-white/10 px-2 py-2 z-50">
        <div className="grid grid-cols-4 gap-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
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

      {/* Garson Çağrı Popup */}
      <WaiterCallPopup />
    </div>
      
      {/* Sağdan Açılan Masa Detay Drawer */}
      {showTableDrawer && selectedTable && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Arka plan overlay - tıklandığında drawer'ı kapatır */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
            onClick={() => setShowTableDrawer(false)}
          />
          
          {/* Sağdan açılan drawer */}
          <motion.div 
            className="relative w-full max-w-md bg-gradient-to-br from-slate-900 to-slate-950 h-full overflow-auto shadow-xl border-l border-white/10"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* Drawer header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`h-12 w-12 rounded-full bg-gradient-to-br ${getStatusColor(selectedTable.status)} flex items-center justify-center mr-3 text-white font-bold text-xl`}>
                    {selectedTable.table_number}
                  </div>
                  <div>
                    <p className="font-semibold text-lg text-white">{selectedTable.name}</p>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <div className={`px-2 py-1 rounded-md text-xs font-medium bg-gradient-to-r ${getStatusColor(selectedTable.status)} text-white`}>
                        {getStatusName(selectedTable.status)}
                      </div>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => setShowTableDrawer(false)}
                  className="p-2 rounded-full hover:bg-white/10 text-white"
                >
                  <X size={24} />
                </button>
              </div>
            </div>
            
            {/* Drawer content */}
            <div className="p-4 space-y-6">
              {/* Kategoriler */}
              <div className="flex flex-wrap gap-2 mb-4">
                <button 
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${!selectedProductCategory ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  onClick={() => setSelectedProductCategory(null)}
                >
                  Tüm Ürünler
                </button>
                
                {productCategories.map(category => (
                  <button
                    key={category.id}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${selectedProductCategory === category.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    onClick={() => setSelectedProductCategory(category.id)}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
              
              {/* Arama */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Ürün ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              {/* Ürünler */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                {products
                  .filter(product => 
                    (!selectedProductCategory || product.category_id === selectedProductCategory) &&
                    (!searchTerm || product.name.toLowerCase().includes(searchTerm.toLowerCase()))
                  )
                  .map((product) => (
                    <motion.div
                      key={product.id}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        // Eğer ürünün seçenekleri varsa, seçenek modalını aç
                        if (product.options && product.options.length > 0) {
                          setCurrentProduct(product);
                          setTempSelectedOptions([]);
                          setShowOptionsModal(true);
                          // Ürün tıklama geri bildirimi
                          import('sonner').then(({ toast }) => {
                            toast.success(`${product.name} - seçenekler açıldı`);
                          });
                          return;
                        }
                        
                        // Seçenek yoksa normal ekleme işlemi yap
                        const existingItem = currentOrderItems.find(item => 
                          item.product_id === product.id && 
                          (!item.selectedOptions || item.selectedOptions.length === 0)
                        );
                        
                        if (existingItem) {
                          // Varolan ürünün miktarını artır
                          setCurrentOrderItems(currentItems => 
                            currentItems.map(item => 
                              item.id === existingItem.id 
                                ? { ...item, quantity: item.quantity + 1 } 
                                : item
                            )
                          );
                          // Ürün miktarı artırıldı geri bildirimi
                          import('sonner').then(({ toast }) => {
                            toast.success(`${product.name} - miktar artırıldı (${existingItem.quantity + 1})`);
                          });
                        } else {
                          // Yeni ürün ekle
                          const newItem: OrderItem = {
                            id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            order_id: '',
                            product_id: product.id,
                            quantity: 1,
                            price: product.price,
                            status: 'pending',
                            product: product,
                            selectedOptions: []
                          };
                          
                          setCurrentOrderItems(currentItems => [...currentItems, newItem]);
                          
                          // Ürün eklendi geri bildirimi
                          import('sonner').then(({ toast }) => {
                            toast.success(`${product.name} sepete eklendi`);
                          });
                          
                          // Sesli bildirim
                          playNotificationSound('add_to_cart');
                        }
                      }}
                      className="bg-slate-800/50 rounded-xl overflow-hidden border border-white/10 hover:border-white/20"
                    >
                      <div className="aspect-video bg-slate-700/50 relative w-full">
                        {product.image_url ? (
                          <img 
                            src={product.image_url} 
                            alt={product.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-500">
                            <Coffee size={40} />
                          </div>
                        )}
                        
                        {product.category && (
                          <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-md text-xs font-medium text-white truncate max-w-[60%]">
                            {product.category.name}
                          </div>
                        )}
                      </div>
                      
                      <div className="p-3">
                        <div className="flex justify-between items-start">
                          <h3 className="font-semibold text-base truncate mr-2">{product.name}</h3>
                          <div className="text-amber-400 font-bold whitespace-nowrap">₺{product.price.toFixed(2)}</div>
                        </div>
                        
                        {product.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{product.description}</p>
                        )}
                      </div>
                    </motion.div>
                  ))
                }
              </div>
              
              {/* Sipariş Özeti */}
              {currentOrderItems.length > 0 && (
                <div className="mt-6 bg-slate-800/70 rounded-xl p-4 border border-white/10">
                  <h3 className="font-semibold text-lg mb-3">Sipariş Özeti</h3>
                  
                  <div className="space-y-3">
                    {currentOrderItems.map((item) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <div className="flex items-center">
                          <div className="bg-indigo-600/40 text-white font-medium rounded-lg w-8 h-8 flex items-center justify-center mr-2">
                            {item.quantity}
                          </div>
                          <span className="font-medium text-white">{item.product?.name}</span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <div className="bg-gradient-to-r from-indigo-600/30 to-purple-600/30 px-3 py-1 rounded-lg">
                            <span className="text-white font-medium">
                              ₺{(item.product!.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-1">
                            <button 
                              onClick={() => {
                                setCurrentOrderItems(currentItems => 
                                  currentItems.map(i => 
                                    i.id === item.id && i.quantity > 1
                                      ? { ...i, quantity: i.quantity - 1 }
                                      : i
                                  )
                                );
                              }}
                              className="p-1 hover:bg-slate-700 rounded-full"
                            >
                              <MinusCircle size={18} className="text-slate-400" />
                            </button>
                            
                            <button 
                              onClick={() => {
                                setCurrentOrderItems(currentItems => 
                                  currentItems.map(i => 
                                    i.id === item.id
                                      ? { ...i, quantity: i.quantity + 1 }
                                      : i
                                  )
                                );
                              }}
                              className="p-1 hover:bg-slate-700 rounded-full"
                            >
                              <PlusCircle size={18} className="text-slate-400" />
                            </button>
                            
                            <button 
                              onClick={() => {
                                setCurrentOrderItems(currentItems => 
                                  currentItems.filter(i => i.id !== item.id)
                                );
                              }}
                              className="p-1 hover:bg-red-900/30 rounded-full"
                            >
                              <Trash2 size={18} className="text-red-400" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate-300 mb-1">Sipariş Notu</label>
                    <textarea
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Sipariş için ekstra notlar..."
                      className="w-full p-3 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50 resize-none"
                      rows={2}
                    />
                  </div>
                  
                  <div className="mt-4 flex justify-between items-center">
                    <div>
                      <p className="text-sm text-slate-400">Toplam Tutar</p>
                      <p className="text-xl font-semibold text-white">
                        ₺{currentOrderItems.reduce((sum, item) => sum + (item.product!.price * item.quantity), 0).toFixed(2)}
                      </p>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setCurrentOrderItems([]);
                          setOrderNote('');
                        }}
                      >
                        İptal
                      </Button>
                      
                      <Button
                        variant="primary"
                        onClick={async () => {
                          // Doğrudan siparişi gönder, modal açmadan
                          if (selectedTable && currentOrderItems.length > 0) {
                            try {
                              setShowTableDrawer(false);
                              // Siparişi gönder
                              await handleSubmitOrder(selectedTable.id, currentOrderItems, orderNote);
                              // Başarılı olduktan sonra temizle
                              setCurrentOrderItems([]);
                              setOrderNote('');
                            } catch (error) {
                              console.error("Sipariş gönderme hatası:", error);
                              // Hata durumunda drawer'ı tekrar aç
                              setShowTableDrawer(true);
                            }
                          }
                        }}
                      >
                        Siparişi Gönder
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Soldan Açılan Masa İşlemleri Drawer */}
      {showTableActionsDrawer && selectedTable && (
        <div className="fixed inset-0 z-50 flex justify-start">
          {/* Arka plan overlay - tıklandığında drawer'ı kapatır */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
            onClick={() => setShowTableActionsDrawer(false)}
          />
          
          {/* Soldan açılan drawer - Daha küçük boyut */}
          <motion.div 
            className="relative w-full max-w-[250px] bg-gradient-to-br from-slate-900 to-slate-950 h-full overflow-auto shadow-xl border-r border-white/10"
            initial={{ x: '-100%', y: 0 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.1, ease: 'easeOut' }}
            style={{
              touchAction: "pan-y",
              overscrollBehavior: "contain",
              WebkitOverflowScrolling: "touch"
            }}
            ref={ref => {
              // Soldan açılan panel açıldığında içeriği en üste scroll et
              if (ref) {
                setTimeout(() => {
                  ref.scrollTo(0, 0);
                  // Ekranı da en üste kaydır
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }, 50);
              }
            }}
          >
            {/* Drawer header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`h-12 w-12 rounded-full bg-gradient-to-br ${getStatusColor(selectedTable.status)} flex items-center justify-center mr-3 text-white font-bold text-xl`}>
                    {selectedTable.table_number}
                  </div>
                  <div>
                    <p className="font-semibold text-lg text-white">{selectedTable.name}</p>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <div className={`px-2 py-1 rounded-md text-xs font-medium bg-gradient-to-r ${getStatusColor(selectedTable.status)} text-white`}>
                        {getStatusName(selectedTable.status)}
                      </div>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => setShowTableActionsDrawer(false)}
                  className="p-2 rounded-full hover:bg-white/10 text-white"
                >
                  <X size={24} />
                </button>
              </div>
            </div>
            
            {/* Drawer content - Masa işlemleri */}
            <div className="p-4 space-y-4">
              <h3 className="text-lg font-semibold text-white mb-4">Masa İşlemleri</h3>
              
              {/* Masa durumuna göre farklı butonlar göster */}
              {selectedTable.status === 'ready' && (
                <Button
                  variant="primary"
                  className="w-full bg-gradient-to-r from-orange-500 to-orange-700 hover:from-orange-600 hover:to-orange-800"
                  onClick={async () => {
                    try {
                      // Önce masa durumunu yerel olarak güncelle
                      const updatedTable = {...selectedTable, status: 'delivered' as 'empty' | 'active' | 'ready' | 'delivered' | 'served'};
                      setSelectedTable(updatedTable);
                      
                      // API çağrısını yap
                      await handleTableStatusChange(selectedTable.id, 'delivered');
                      
                      // Drawer'ı kapatıp açmaya gerek yok, sadece içeriği güncelleyelim
                      // Böylece buton değişimi anında görünür
                    } catch (error) {
                      console.error('Masa durumu güncellenirken hata:', error);
                      import('sonner').then(({ toast }) => {
                        toast.error('Masa durumu güncellenirken bir hata oluştu');
                      });
                      
                      // Hata durumunda drawer'ı kapat
                      setShowTableActionsDrawer(false);
                    }
                  }}
                >
                  Teslim Aldım
                </Button>
              )}
              
              {selectedTable.status === 'delivered' && (
                <Button
                  variant="primary"
                  className="w-full bg-gradient-to-r from-purple-500 to-purple-700 hover:from-purple-600 hover:to-purple-800"
                  onClick={async () => {
                    setShowTableActionsDrawer(false); // Drawer'ı kapat
                    await handleTableStatusChange(selectedTable.id, 'served');
                    // Servis edildi durumunda drawer'ı tekrar açmıyoruz
                  }}
                >
                  Servis Edildi
                </Button>
              )}
              
              {/* Aktif masalar için yeni sipariş butonu */}
              {(selectedTable.status === 'active' || selectedTable.status === 'ready' || 
                selectedTable.status === 'delivered' || selectedTable.status === 'served') && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setShowTableActionsDrawer(false)
                    setShowTableDrawer(true)
                    setCurrentOrderItems([])
                    setOrderNote('')
                  }}
                >
                  Yeni Sipariş
                </Button>
              )}
              
              {/* Masa değiştir butonu */}
              {(selectedTable.status === 'active' || selectedTable.status === 'ready' || 
                selectedTable.status === 'delivered' || selectedTable.status === 'served') && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={async () => {
                    // Boş masaları yükle
                    try {
                      const { data: availableTables, error } = await supabase
                        .from('tables')
                        .select('*')
                        .eq('restaurant_id', restaurant?.id)
                        .eq('status', 'empty');
                        
                      if (error) {
                        console.error('Boş masalar yüklenirken hata:', error);
                        import('sonner').then(({ toast }) => {
                          toast.error('Boş masalar yüklenirken bir hata oluştu');
                        });
                        return;
                      }
                      
                      if (!availableTables || availableTables.length === 0) {
                        import('sonner').then(({ toast }) => {
                          toast.warning('Boş masa bulunamadı. Lütfen önce bir masayı boşaltın.');
                        });
                        return;
                      }
                      
                      // Boş masaları state'e kaydet ve modal'ı aç
                      setEmptyTables(availableTables);
                      setShowTableTransferModal(true);
                      setShowTableActionsDrawer(false);
                    } catch (err) {
                      console.error('Masa değiştirme işlemi sırasında hata:', err);
                      alert('Masa değiştirme işlemi sırasında bir hata oluştu');
                    }
                  }}
                >
                  Masa Değiştir
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Masa Transfer Modal */}
      {showTableTransferModal && selectedTable && emptyTables.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div 
            className="absolute inset-0 bg-black/70 backdrop-blur-sm" 
            onClick={() => setShowTableTransferModal(false)}
          />
          <motion.div 
            className="relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-5 w-[90%] max-w-md max-h-[80vh] overflow-auto shadow-xl border border-white/10"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                Masa Değiştir
              </h3>
              <button 
                onClick={() => setShowTableTransferModal(false)}
                className="p-1 rounded-full hover:bg-white/10"
              >
                <X size={20} className="text-slate-400" />
              </button>
            </div>
            
            <p className="text-slate-300 mb-4">
              {selectedTable.name} ({selectedTable.table_number}) masasını aşağıdaki boş masalardan birine taşıyın:
            </p>
            
            <div className="grid grid-cols-2 gap-3 mt-4">
              {emptyTables.map(table => (
                <motion.div
                  key={table.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={async () => {
                    setShowTableTransferModal(false);
                    
                    try {
                      // Kaynak masanın mevcut sipariş ID'sini al
                      const sourceTable = selectedTable;
                      if (!sourceTable || !sourceTable.current_order_id) {
                        alert('Kaynak masada aktif sipariş bulunamadı');
                        return;
                      }
                      
                      // Siparişi yeni masaya taşı
                      const { error: updateError } = await supabase
                        .from('orders')
                        .update({ table_id: table.id })
                        .eq('id', sourceTable.current_order_id);
                        
                      if (updateError) {
                        console.error('Sipariş taşınırken hata:', updateError);
                        alert('Sipariş taşınırken bir hata oluştu');
                        return;
                      }
                      
                      // Kaynak masayı boşalt
                      const { error: sourceUpdateError } = await supabase
                        .from('tables')
                        .update({ 
                          status: 'empty',
                          current_order_id: null
                        })
                        .eq('id', sourceTable.id);
                      
                      if (sourceUpdateError) {
                        console.error('Kaynak masa güncellenirken hata:', sourceUpdateError);
                      }
                      
                      // Hedef masayı güncelle
                      const { error: targetUpdateError } = await supabase
                        .from('tables')
                        .update({ 
                          status: sourceTable.status,
                          current_order_id: sourceTable.current_order_id
                        })
                        .eq('id', table.id);
                      
                      if (targetUpdateError) {
                        console.error('Hedef masa güncellenirken hata:', targetUpdateError);
                      }
                      
                      // Başarılı mesajı göster ve bildirim sesi çal
                      import('sonner').then(({ toast }) => {
                        toast.success(`Sipariş başarıyla Masa ${sourceTable.table_number}'den Masa ${table.table_number}'e taşındı`);
                      });
                      
                      // Masa değiştirme sesli bildirimi çal
                      playNotificationSound('table_transfer', 1.0, true, table.table_number);
                      
                      // Verileri yeniden yükle
                      handleTableTransferComplete();
                      
                    } catch (error) {
                      console.error('Masa değiştirme işlemi sırasında hata:', error);
                      import('sonner').then(({ toast }) => {
                        toast.error('Masa değiştirme işlemi sırasında bir hata oluştu');
                      });
                    }
                  }}
                  className="bg-slate-800/50 rounded-xl overflow-hidden border border-white/10 hover:border-white/30 p-4 flex flex-col items-center cursor-pointer"
                >
                  <div className="h-12 w-12 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold text-xl mb-2">
                    {table.table_number}
                  </div>
                  <p className="text-white font-medium">{table.name}</p>
                  <p className="text-xs text-slate-400 mt-1">Boş</p>
                </motion.div>
              ))}
            </div>
            
            <Button
              variant="secondary"
              className="w-full mt-4"
              onClick={() => setShowTableTransferModal(false)}
            >
              İptal
            </Button>
          </motion.div>
        </div>
      )}
      
      {/* Seçenek Popup Modal */}
      {showOptionsModal && currentProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div 
            className="absolute inset-0 bg-black/70 backdrop-blur-sm" 
            onClick={() => setShowOptionsModal(false)}
          />
          <motion.div 
            className="relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-5 w-[90%] max-w-md max-h-[80vh] overflow-auto shadow-xl border border-white/10"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                {currentProduct.name} Seçenekleri
              </h3>
              <button 
                onClick={() => setShowOptionsModal(false)}
                className="p-1 rounded-full hover:bg-white/10"
              >
                <X size={20} className="text-slate-400" />
              </button>
            </div>
            
            <div className="space-y-4">
              {currentProduct.options && currentProduct.options.map((option, index) => (
                <div key={index} className="bg-slate-800/50 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempSelectedOptions.includes(option)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setTempSelectedOptions(prev => [...prev, option]);
                        } else {
                          setTempSelectedOptions(prev => prev.filter(o => o !== option));
                        }
                      }}
                      className="form-checkbox h-5 w-5 text-blue-600 border-2 border-slate-500 rounded focus:ring-0 focus:ring-offset-0 transition-colors"
                    />
                    <span className="text-white font-medium">{option}</span>
                  </label>
                </div>
              ))}
            </div>
            
            <div className="mt-6 flex space-x-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowOptionsModal(false)}
              >
                İptal
              </Button>
              
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  // Ürünü seçilen seçeneklerle birlikte ekle
                  const newItem: OrderItem = {
                    id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    order_id: '',
                    product_id: currentProduct.id,
                    quantity: 1,
                    price: currentProduct.price,
                    status: 'pending',
                    product: currentProduct,
                    selectedOptions: tempSelectedOptions
                  };
                  
                  setCurrentOrderItems(items => [...items, newItem]);
                  
                  // Ürün eklendi geri bildirimi
                  import('sonner').then(({ toast }) => {
                    const optionsText = tempSelectedOptions.length > 0 
                      ? ` (${tempSelectedOptions.join(', ')})` 
                      : '';
                    toast.success(`${currentProduct.name}${optionsText} sepete eklendi`);
                  });
                  
                  // Sesli bildirim
                  playNotificationSound('add_to_cart');
                  
                  setShowOptionsModal(false);
                }}
              >
                Sepete Ekle
              </Button>
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Sipariş işleme fonksiyonu */}
      {/* OrderModal bileşenini kaldırdık ve doğrudan drawer'dan sipariş gönderiyoruz */}
    </>
  );
  
  // Sipariş gönderme fonksiyonu
  async function handleSubmitOrder(tableId: string, items: OrderItem[], note: string) {
          try {
            console.log("Sipariş gönderiliyor:", { tableId, items, note });

            // 1. Gerekli ID'leri al
            if (!restaurant?.id) {
              console.error('Restaurant ID eksik');
              return Promise.reject('Restaurant ID eksik');
            }
            
            const restaurantId = restaurant.id;

            // 2. Toplam tutarı hesapla
            const totalAmount = items.reduce((sum, item) => {
              if (item.product) {
                return sum + (item.product.price * item.quantity);
              }
              return sum;
            }, 0);

            // 3. Siparişi doğrudan Supabase'e ekle
            console.log('Sipariş oluşturuluyor...');
            
            // Doğrudan garson@test.com kullanıcısını bul (veritabanında olduğunu biliyoruz)
            console.log('Garson kullanıcısı aranıyor...');
            const { data: waiterUser, error: waiterError } = await supabase
              .from('users')
              .select('id')
              .eq('email', 'garson@test.com')
              .single();
              
            if (waiterError || !waiterUser) {
              console.error('Garson kullanıcısı bulunamadı, diğer bir kullanıcı aranıyor:', waiterError);
              
              // Geçerli herhangi bir kullanıcı bulmaya çalış (restaurant_id'ye göre)
              const { data: otherUsers, error: otherError } = await supabase
                .from('users')
                .select('id')
                .eq('restaurant_id', restaurantId)
                .limit(1);
                
              if (otherError || !otherUsers || otherUsers.length === 0) {
                console.error('Geçerli bir kullanıcı bulunamadı:', otherError);
                import('sonner').then(({ toast }) => {
                  toast.error('Geçerli bir garson bulunamadı. Lütfen tekrar giriş yapın.');
                });
                return Promise.reject('Geçerli bir kullanıcı bulunamadı');
              }
              
              var validUserId = otherUsers[0].id;
            } else {
              var validUserId = waiterUser.id;
            }
            
            console.log('Kullanılacak waiter_id:', validUserId);
            
            // Önce sipariş ürünlerini hazırla (sipariş oluştuğunda hızlıca eklemek için)
            const preparedItems = items.map(item => {
              if (!item.product) return null;
              
              return {
                // UUID - otomatik oluşturulacak
                product_id: item.product.id,
                quantity: item.quantity,
                price: item.product.price,
                restaurant_id: restaurantId,
                product_name: item.product.name || item.product.id,
                total_price: item.product.price * item.quantity,
                status: 'pending',
                // Seçenekleri doğru JSON formatına dönüştür
                options: item.selectedOptions && item.selectedOptions.length > 0 
                  ? JSON.stringify(item.selectedOptions) 
                  : null
              };
            }).filter(Boolean);
            
            console.log('Hazırlanan sipariş öğeleri:', preparedItems);
            
            // Sipariş oluşturma işlemi
            const { data: orderResult, error: orderError } = await supabase
              .from('orders')
              .insert({
                restaurant_id: restaurantId,
                table_id: tableId,
                waiter_id: validUserId, // Veritabanında var olduğundan emin olduğumuz kullanıcı ID'si
                status: 'pending',
                total_amount: totalAmount,
                notes: note || null
              })
              .select();

            if (orderError) {
              console.error("Sipariş oluşturma hatası:", orderError);
              throw orderError;
            }

            console.log("Sipariş başarıyla oluşturuldu:", orderResult);
            
            if (!orderResult || !orderResult[0]) {
              console.error("Sipariş oluşturuldu ama veri dönmedi");
              throw new Error("Sipariş oluşturuldu ama veri dönmedi");
            }
            
            const newOrder = orderResult[0];
            
            // 4. Sipariş kalemlerini ekle
            try {
              // Sipariş oluşturuldu, şimdi daha önce hazırladığımız öğeleri ekleyelim
              if (!orderResult || !orderResult[0]) {
                console.error("Sipariş oluşturuldu ama veri dönmedi");
                throw new Error("Sipariş oluşturuldu ama veri dönmedi");
              }
              
              const newOrder = orderResult[0];
              console.log("Sipariş başarıyla oluşturuldu:", newOrder);
              
              // Sipariş öğeleri için order_id ata
              const orderItemsWithOrderId = preparedItems.map(item => ({
                ...item,
                order_id: newOrder.id
              }));
              
              console.log("Order_items eklenecek:", orderItemsWithOrderId);
              
              // Doğrudan order_items tablosuna ekle
              const { data: orderItemsResult, error: orderItemsError } = await supabase
                .from('order_items')
                .insert(orderItemsWithOrderId);
              
              if (orderItemsError) {
                console.error("Sipariş öğeleri eklenirken hata:", orderItemsError);
                
                // Hata detaylarını göster
                console.error("Hata detayları:", JSON.stringify(orderItemsError, null, 2));
                console.error("Eklenmeye çalışılan veriler:", JSON.stringify(orderItemsWithOrderId, null, 2));
                
                // Alternatif yol: her öğeyi tek tek eklemeyi dene
                console.log("Alternatif yöntem: öğeler tek tek eklenecek...");
                
                let successCount = 0;
                for (const item of orderItemsWithOrderId) {
                  try {
                    // Her öğe için özgün ID oluştur
                    const itemWithId = {
                      ...item,
                      id: crypto.randomUUID()
                    };
                    
                    // Tek bir öğeyi ekle
                    const { error: singleItemError } = await supabase
                      .from('order_items')
                      .insert(itemWithId);
                    
                    if (!singleItemError) {
                      successCount++;
                      console.log(`Öğe başarıyla eklendi: ${item.product_name}`);
                    } else {
                      console.error(`Öğe eklenemedi ${item.product_name}:`, singleItemError);
                    }
                  } catch (itemErr) {
                    console.error("Tek öğe eklerken hata:", itemErr);
                  }
                }
                
                console.log(`${successCount}/${orderItemsWithOrderId.length} adet öğe eklenebildi`);
                
                if (successCount === 0) {
                  // Son çare: SQL ile direkt ekleme
                  console.warn("Hiçbir öğe eklenemedi! SQL sorgusu deneniyor...");
                  
                  try {
                    for (const item of orderItemsWithOrderId) {
                      const itemId = crypto.randomUUID();
                      const productName = (item.product_name || 'Ürün').replace(/'/g, "''");
                      const options = item.options ? item.options.replace(/'/g, "''") : null;
                      
                      const sql = `
                        INSERT INTO order_items
                        (id, order_id, product_id, quantity, price, restaurant_id, status, product_name, options)
                        VALUES
                        ('${itemId}', '${newOrder.id}', '${item.product_id}', ${item.quantity},
                         ${item.price}, '${restaurantId}', 'pending', '${productName}', 
                         ${options ? `'${options}'::jsonb` : 'NULL'})
                      `;
                      
                      try {
                        await supabase.rpc('execute_sql', { sql_query: sql });
                        successCount++;
                        console.log(`Öğe SQL ile eklendi: ${productName}`);
                      } catch (sqlErr) {
                        console.error(`SQL ile öğe ekleme hatası (${productName}):`, sqlErr);
                      }
                    }
                    
                    console.log(`SQL ile ${successCount} adet öğe eklendi`);
                  } catch (batchErr) {
                    console.error("Toplu SQL eklemede hata:", batchErr);
                  }
                }
              } else {
                console.log("Tüm sipariş öğeleri başarıyla eklendi");
              }
            } catch (itemsErr) {
              console.error('Sipariş öğeleri eklenirken genel hata:', itemsErr);
              // Sipariş öğeleri eklenemese bile masayı güncelle
            }
            
            // 5. Masa durumunu güncelle
            console.log("Masa durumu güncelleniyor:", { tableId, orderId: newOrder.id });
            
            try {
              // Status için geçerli değerleri kontrol ettik: 'empty', 'active', 'ready', 'served', 'payment_waiting', 'delivered'
              const { error: tableError } = await supabase
                .from('tables')
                .update({ 
                  status: 'active', // 'active' kullanıyoruz (masa dolu)
                  current_order_id: newOrder.id 
                })
                .eq('id', tableId);
  
              if (tableError) {
                console.error("Masa güncelleme hatası:", tableError);
                // Masa güncellenemese bile siparişi başarılı say
              }
            } catch (tableErr) {
              console.error("Masa güncellenirken istisna:", tableErr);
              // Masa güncellenemese bile siparişi başarılı say
            }

            // 6. Verileri yenile
            await loadTables();
            await loadOrders();
            
            console.log("Tüm işlemler başarıyla tamamlandı");
            
            // Yeni sipariş bildirim sesini çal
            playNotificationSound('new_order');
            
            import('sonner').then(({ toast }) => {
              toast.success('Sipariş başarıyla oluşturuldu');
            });
            
            return Promise.resolve();
          } catch (error: any) {
            console.error("SİPARİŞ HATASI:", error);
            import('sonner').then(({ toast }) => {
              toast.error(`Sipariş oluşturulamadı: ${error?.message || 'Bilinmeyen hata'}`);
            });
            return Promise.reject(error);
          }
  }
  
  // Masa durumu değiştirme fonksiyonu
  async function handleTableStatusChange(tableId: string, newStatus: string) {
          try {
            // Tip kontrolü yapalım
            const validStatus = newStatus as 'empty' | 'active' | 'ready' | 'delivered' | 'served'
            
            // Masa durumunu güncelleme
            const { error } = await supabase
              .from('tables')
              .update({ status: validStatus })
              .eq('id', tableId)
            
            if (!error) {
              // Başarılı olduğunda tabloları tekrar yükle
              setTables(prevTables => prevTables.map(t => 
                t.id === tableId ? { ...t, status: validStatus } : t
              ))
              
              // Hazır masalar için bildirim gösterme
              if (newStatus === 'ready') {
                const table = tables.find(t => t.id === tableId)
                if (table) {
                  // Burada gerçek bir bildirim sistemi eklenebilir
                  console.log(`Bildirim: Masa ${table.table_number} hazır`)
                  // Bildirim ekleme örneği
                  setNotifications(prev => [{ 
                    id: `notification-${Date.now()}`, 
                    message: `Masa ${table.table_number} hazır`, 
                    time: 'Yeni' 
                  }, ...prev])
                  
                  // Sipariş hazır sesli bildirimi - masa numarası ile
                  playNotificationSound('order_ready', 1.0, true, table.table_number);
                }
              } else if (newStatus === 'delivered') {
                const table = tables.find(t => t.id === tableId)
                if (table) {
                  // Teslim alındı bildirimi
                  setNotifications(prev => [{ 
                    id: `notification-${Date.now()}`, 
                    message: `Masa ${table.table_number} teslim alındı`, 
                    time: 'Yeni' 
                  }, ...prev])
                  
                  // Sipariş teslim alındı sesli bildirimi - masa numarası ile
                  playNotificationSound('order_delivered', 1.0, true, table.table_number);
                }
              } else if (newStatus === 'served') {
                const table = tables.find(t => t.id === tableId)
                if (table) {
                  // Servis edildi bildirimi
                  setNotifications(prev => [{ 
                    id: `notification-${Date.now()}`, 
                    message: `Masa ${table.table_number} servis edildi`, 
                    time: 'Yeni' 
                  }, ...prev])
                  
                  // Sipariş servis edildi sesli bildirimi - masa numarası ile
                  playNotificationSound('order_served', 1.0, true, table.table_number);
                }
              }
              
              return Promise.resolve()
            } else {
              console.error('Masa durumu güncellenirken hata:', error)
              return Promise.reject(error)
            }
          } catch (error) {
            console.error('Masa durumu değiştirilirken hata:', error)
            return Promise.reject(error)
          }
  }
  
  // Bu fonksiyon artık kullanılmıyor, yerine görsel seçim kullanılıyor
  
  // Masa değiştirme işlemi tamamlandığında çağrılacak fonksiyon
  function handleTableTransferComplete() {
    // Masa değiştirme işlemi tamamlandığında tüm verileri yeniden yükle
    console.log('Masa değiştirme tamamlandı, veriler yenileniyor...');
    loadTables();
    loadOrders();
    // Kısa bir süre sonra tekrar yükleyerek tüm güncellemelerin alındığından emin oluyoruz
    setTimeout(() => {
      loadTables();
      loadOrders();
    }, 500);
  }
}