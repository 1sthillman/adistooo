import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { playNotificationSound, showInAppNotification, setUserRole } from '../utils/audioNotifications'
import GlobalNotificationPopup from '../components/GlobalNotificationPopup'
import { printThermalReceipt } from '../utils/receiptPrinter'
import type { Order as OrderType } from '../types/order'
import { toast } from 'sonner'
import { 
  CreditCard,
  Banknote,
  Bell,
  Search,
  CheckCircle,
  User,
  Settings,
  Receipt,
  Printer,
  Clock,
  ArrowRight,
  ArrowLeft,
  X
} from 'lucide-react'
import { motion } from 'framer-motion'
import { 
  PageLayout, 
  Card, 
  CardContent, 
  CardHeader, 
  CardFooter,
  Button, 
  StatusBadge,
  AnimatedSection,
  StatCard
} from '../components/ui/Layouts'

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

// Sipariş tipi
interface Order {
  id: string
  restaurant_id: string
  table_id: string
  waiter_id?: string // İsteğe bağlı hale getir
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid' | 'served'
  created_at: string
  items: OrderItem[]
  total_amount: number
  notes?: string | null
  table?: Table | any // Supabase'den gelen veri yapısına uyum için any ekle
  tables?: Table | any // Supabase'den gelen veri yapısına uyum için any ekle
  waiter?: {
    full_name: string
  } | any // Supabase'den gelen veri yapısına uyum için any ekle
}

// Sipariş öğesi tipi
interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid' | 'served'
  notes?: string | null
  options?: string[] | string | null  // String (JSON) veya dizi olabilir
  product?: {
    name: string
    description?: string | null
    price: number
    image_url?: string | null
    options?: string[] | string | null
  } | any // Supabase'den gelen veri yapısına uyum için any ekle
}

// Ödeme tipi
interface Payment {
  id: string
  order_id: string
  amount: number
  payment_method?: 'cash' | 'card'
  payment_type?: 'cash' | 'card'
  method?: 'cash' | 'card'  // veritabanında bu isimle tanımlı
  type?: 'cash' | 'card'    // veritabanında bu isimle tanımlı
  status: 'completed' | 'refunded'
  created_at: string
}

export function CashierPanel(): React.ReactElement {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'tables' | 'payments' | 'settings' | 'profile'>('tables')
  const [tables, setTables] = useState<Table[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash')
  const [cashAmount, setCashAmount] = useState<number>(0)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showTableDrawer, setShowTableDrawer] = useState(false)
  const [todayTotal, setTodayTotal] = useState<number>(0)
  const [cashTotal, setCashTotal] = useState<number>(0)
  const [cardTotal, setCardTotal] = useState<number>(0)
  const [todayCashTotal, setTodayCashTotal] = useState<number>(0)
  const [todayCardTotal, setTodayCardTotal] = useState<number>(0)
  const [notifications] = useState<{id: string; message: string; time: string}[]>([
    {id: '1', message: 'Masa 5 ödemesi alındı', time: '2 dakika önce'},
    {id: '2', message: 'Masa 3 servis edildi', time: '15 dakika önce'},
  ])
  
  // Scroll yönetimi için ref
  const mainContainerRef = React.useRef<HTMLDivElement>(null);
  
  // Mobil scroll optimizasyonu için gecikme değeri
  const scrollThrottleValue = 50;
  
  // Kaydırma işlemi için throttled fonksiyonu
  const optimizeScroll = useCallback(() => {
    // Mobile için scroll performansını iyileştir
    document.body.classList.add('mobile-optimized');
    document.body.classList.add('scrollable-area');
    document.body.setAttribute('data-scrollable', 'true');
    
    // Performans iyileştirmeleri için bileşen render'ı sırasında
    // html ve body elementlerine overflow-auto ve scroll-behavior: smooth ekle
    document.documentElement.style.scrollBehavior = 'smooth';
    document.documentElement.style.overscrollBehaviorY = 'contain'; // Kaydırma davranışını iyileştir
    
    // Mobil görünüm için scroll performans ayarları
    document.body.style.willChange = 'transform';
    document.body.style.backfaceVisibility = 'hidden';
    document.body.style.touchAction = 'pan-y'; // Dikey kaydırmayı etkinleştir
    document.body.style.overflowY = 'auto'; // Dikey kaydırmayı etkinleştir
    
    // Kaydırma alanlarını ayarla
    document.querySelectorAll('.scrollable-area, .overflow-y-auto, .overflow-auto, [data-scrollable]').forEach(el => {
      const element = el as HTMLElement;
      element.style.overflowY = 'auto';
      element.style.touchAction = 'pan-y';
      element.style.overscrollBehaviorY = 'contain';
      element.style.willChange = 'transform';
      
      // TypeScript'in tanımadığı özellikleri setAttribute ile ayarla
      element.setAttribute('style', (element.getAttribute('style') || '') + '; -webkit-overflow-scrolling: touch;');
    });
    
    // Mobil için özel CSS değişkenleri
    document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    
    // Mobil cihazlarda viewport yüksekliğini düzelt (iOS için)
    const fixMobileHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    };
    
    window.addEventListener('resize', fixMobileHeight);
    fixMobileHeight(); // İlk yükleme
    
    return () => {
      document.body.classList.remove('mobile-optimized');
      document.body.classList.remove('scrollable-area');
      document.body.removeAttribute('data-scrollable');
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
  
  // Sayfa yüklendiğinde scroll optimizasyonunu uygula
  useEffect(() => {
    const cleanup = optimizeScroll();
    return cleanup;
  }, [optimizeScroll]);
  
  const { restaurant, user } = useAuthStore()
  
  useEffect(() => {
    // Kullanıcı rolünü ayarla - Kasiyer paneli
    setUserRole('cashier');
    
    if (restaurant?.id) {
      // Android'de bildirimleri istemiyoruz, çünkü çökmeye sebep oluyor
      console.log('Android platformunda bildirim izinleri atlandı.');
      
      // Tüm verileri paralel olarak yükle - daha hızlı yükleme için
      Promise.all([
        loadTables(),
        loadPayments(),
        loadOrders()
      ])
      .then(() => {
        console.log('Tüm veriler paralel olarak yüklendi');
      })
      .catch(err => {
        console.error('Paralel veri yükleme hatası:', err);
      });
      
      // Realtime aboneliği
      const tablesSubscription = supabase
        .channel('tables-channel-all-cashier')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'tables',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Kasiyer paneli: Masa değişikliği algılandı:', payload)
          
          // Anlık masa güncelleme fonksiyonunu çağır
          handleRealtimeTableUpdate(payload);
          
          // Siparişleri ve ödemeleri güncelle - timeout ile geciktir
          setTimeout(() => loadPayments(), 500);
          setTimeout(() => loadOrders(), 1000);
        })
        .subscribe()
      
      const ordersSubscription = supabase
        .channel('orders-channel-all-cashier')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'orders',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Kasiyer paneli: Sipariş değişikliği algılandı:', payload)
          
          // Anlık sipariş güncelleme için özel fonksiyonu çağır
          handleRealtimeOrderUpdate(payload);
          
          // Sipariş durumuna göre bildirim göster
          if (payload.new && payload.old && typeof payload.new === 'object' && typeof payload.old === 'object') {
            // Sipariş güncellendi
            if (payload.new && 'status' in payload.new && 'status' in payload.old) {
              // Sipariş servis edildi bildirimi - sadece yeni servis edilenler için
              if (payload.new.status === 'served' && payload.old.status !== 'served') {
                // Sipariş servis edildi bildirimi
                playNotificationSound('order_served');
                
                // Masa bilgisini bul
                if (payload.new && typeof payload.new === 'object' && 'table_id' in payload.new && payload.new.table_id) {
                  const tableId = payload.new.table_id as string;
                  
                  // Masa bilgisini bul
                  supabase
                    .from('tables')
                    .select('table_number, name')
                    .eq('id', tableId)
                    .single()
                    .then(({ data: table, error }) => {
                      if (!error && table) {
                        // Masa seçili değilse otomatik olarak seç
                        if (!selectedTable) {
                          // Masa detaylarını al ve seç
                          supabase
                            .from('tables')
                            .select('*, categories(*)')
                            .eq('id', tableId)
                            .single()
                            .then(({ data: fullTable }) => {
                              if (fullTable) {
                                setSelectedTable(fullTable);
                                
                                // Bu masaya ait siparişleri al
                                const tableOrders = orders.filter(order => order.table_id === tableId);
                                if (tableOrders.length > 0) {
                                  setSelectedOrder(tableOrders[0]);
                                }
                              }
                            });
                        }
                        
                        // Uygulama içi bildirim göster - tarayıcı bildirimi yerine
                        showInAppNotification('order_served', table.table_number);
                      }
                    });
                }
              }
            }
          }
          
          // Masaları ve ödemeleri de güncelle
          loadTables();
          loadPayments();
        })
        .subscribe()
        
      const paymentsSubscription = supabase
        .channel('payments-channel-all')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'payments',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          console.log('Kasiyer paneli: Ödeme değişikliği algılandı:', payload)
          // Ödeme değişikliklerinde ödemeleri ve istatistikleri güncelle - gecikmeli olarak
          setTimeout(() => {
            loadPayments().catch(err => {
              console.error('Realtime sonrası ödeme yükleme hatası:', err)
            })
          }, 500)
          
          // Yeni ödeme eklendiyse sesli bildirim çal
          if (payload.eventType === 'INSERT') {
            playNotificationSound('payment_received')
          }
        })
        .subscribe()
      
      // Günlük ciro sıfırlama için timer
      const midnightReset = setInterval(() => {
        const now = new Date()
        // Gece yarısını kontrol et (00:00:00)
        if (now.getHours() === 0 && now.getMinutes() === 0 && now.getSeconds() === 0) {
          console.log('Günlük ciro sıfırlanıyor...')
          loadPayments() // Yeni gün için ödemeleri yeniden yükle
        }
      }, 1000) // Her saniye kontrol et
      
      return () => {
        supabase.removeChannel(tablesSubscription)
        supabase.removeChannel(ordersSubscription)
        supabase.removeChannel(paymentsSubscription)
        clearInterval(midnightReset)
      }
    }
  }, [restaurant?.id])
  
  // Masaları yükle
  const loadTables = async () => {
    try {
      setIsLoading(true)
      
      // Tüm masaları yükle - sadece servis edilmiş olanlarla sınırlandırma
      const { data, error } = await supabase
        .from('tables')
        .select('id, table_number, name, status, category_id, restaurant_id, current_order_id, categories(id, name)')
        .eq('restaurant_id', restaurant?.id)
        .in('status', ['served', 'active', 'ready', 'delivered'])
      
      if (error) throw error
      setTables(data || [])
      
      return data // Promise zinciri için dönüş değeri ekle
    } catch (err: any) {
      console.error('Masalar yüklenirken hata:', err)
      return [] // Hata durumunda boş dizi dön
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
      const updatedTable = payload.new
      
      // İlgi duyulan durumlar - tüm aktif masaları dahil et
      if (!['served', 'active', 'ready', 'delivered'].includes(updatedTable.status)) return;
      
      // Kategori bilgisini almak için ek sorgu yap
      supabase
        .from('tables')
        .select('*, categories(*)')
        .eq('id', updatedTable.id)
        .single()
        .then(({ data: tableWithCategory, error }) => {
          if (!error && tableWithCategory) {
            console.log('Güncellenen masa detayları:', tableWithCategory)
            
            // Mevcut masaları güncelle
            setTables(currentTables => {
              // Eğer masa zaten listede varsa güncelle
              const tableExists = currentTables.some(table => table.id === tableWithCategory.id)
              
              if (tableExists) {
                return currentTables.map(table => 
                  table.id === tableWithCategory.id ? tableWithCategory : table
                )
              } else {
                // Yeni masayı ekle (sadece servis edilmiş masalar için)
                return [...currentTables, tableWithCategory]
              }
            })
          }
        })
    }
    
    // Yeni masa eklendi - tüm aktif masaları dahil et
    else if (payload.eventType === 'INSERT' && ['served', 'active', 'ready', 'delivered'].includes(payload.new.status)) {
      const newTable = payload.new
      
      // Kategori bilgisini almak için ek sorgu yap
      supabase
        .from('tables')
        .select('*, categories(*)')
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
    
    // Masa silindi veya durumu değişti
    else if (payload.eventType === 'DELETE' || 
            (payload.eventType === 'UPDATE' && !['served', 'active', 'ready', 'delivered'].includes(payload.new.status))) {
      const tableId = payload.old?.id || payload.new?.id
      if (tableId) {
        setTables(currentTables => currentTables.filter(table => table.id !== tableId))
      }
    }
  }
  
  // Siparişleri yükle - Optimizasyon için yeniden yazıldı
  const loadOrders = async () => {
    try {
      // Eğer restaurant id yoksa işlemi sonlandır
      if (!restaurant?.id) {
        console.log('Restaurant ID bulunamadı, siparişler yüklenemedi')
        return
      }
      
      // Performans için önbellek anahtarı
      const cacheKey = `orders_${restaurant.id}_${Date.now()}`;
      
      // Önbellekten veri var mı kontrol et
      const cachedOrders = sessionStorage.getItem(cacheKey);
      if (cachedOrders) {
        try {
          const parsedOrders = JSON.parse(cachedOrders);
          console.log('Siparişler önbellekten yüklendi');
          setOrders(parsedOrders);
          return;
        } catch (e) {
          console.warn('Önbellek ayrıştırma hatası:', e);
          // Önbellek hatası durumunda devam et
        }
      }
      
      // Doğrudan siparişleri yükle - masa filtrelemesi olmadan
      // Bu daha hızlı çalışacak çünkü tek bir sorgu yapılıyor
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          tables(*),
          waiter:users(full_name),
          items:order_items(
            *,
            product:products(*)
          )
        `)
        .eq('restaurant_id', restaurant.id)
        .in('status', ['pending', 'preparing', 'ready', 'delivered', 'served']) // Tüm aktif siparişleri al
        .order('created_at', { ascending: false })
        .limit(30) // Sorgu boyutunu küçült
      
      if (error) {
        console.error('Sipariş sorgusu hatası:', error)
        throw error
      }
      
      if (!data || data.length === 0) {
        console.log('Aktif sipariş bulunamadı')
        setOrders([])
        return
      }
      
      // Siparişlerin toplam tutarlarını doğru hesapla
      const processedOrders = data.map(order => {
        // Sipariş öğelerinden toplam tutarı hesapla
        if (order.items && order.items.length > 0) {
          let calculatedTotal = 0
          order.items.forEach((item: OrderItem) => {
            calculatedTotal += item.price * item.quantity
          })
          
          // Eğer hesaplanan tutar kayıtlı tutardan farklıysa, düzelt
          if (calculatedTotal !== order.total_amount) {
            console.log(`Sipariş ${order.id} tutarı düzeltildi: ${calculatedTotal} (önceki: ${order.total_amount})`)
            order.total_amount = calculatedTotal
          }
        }
        return order
      })
      
      setOrders(processedOrders)
      
      // Seçili masa varsa, o masanın siparişlerini güncelle
      if (selectedTable) {
        const tableOrders = processedOrders.filter(order => order.table_id === selectedTable.id)
        if (tableOrders.length > 0) {
          setSelectedOrder(tableOrders[0])
        }
      }
      
    } catch (err: any) {
      console.error('Siparişler yüklenirken hata:', err)
    }
  }
  
  // Anlık sipariş güncelleme fonksiyonu - Realtime için
  const handleRealtimeOrderUpdate = (payload: any) => {
    console.log('Realtime sipariş güncellemesi alındı:', payload)
    
    // Yeni sipariş eklendi - servis edilmiş olarak
    if ((payload.eventType === 'INSERT' && 
         (payload.new.status === 'delivered' || payload.new.status === 'ready' || payload.new.status === 'served')) || 
        (payload.eventType === 'UPDATE' && 
         (payload.new.status === 'delivered' || payload.new.status === 'ready' || payload.new.status === 'served') && 
         !(payload.old.status === 'delivered' || payload.old.status === 'ready' || payload.old.status === 'served'))) {
      
      // Yeni sipariş bilgilerini al
      const newOrder = payload.new
      
      // Sipariş detaylarını almak için ek sorgu yap - sınırlı veri çek
      supabase
        .from('orders')
        .select(`
          id, 
          restaurant_id,
          table_id,
          status,
          total_amount,
          created_at,
          tables(id, table_number, name, status),
          waiter:users(full_name),
          items:order_items(
            id, 
            order_id, 
            product_id, 
            quantity, 
            price,
            status,
            product:products(name, price)
          )
        `)
        .eq('id', newOrder.id)
        .single()
        .then(({ data: orderWithDetails, error }) => {
          if (!error && orderWithDetails) {
            console.log('Yeni servis edilmiş sipariş detayları:', orderWithDetails)
            
            // Sipariş öğelerinden toplam tutarı hesapla
            if (orderWithDetails.items && orderWithDetails.items.length > 0) {
              let calculatedTotal = 0
              orderWithDetails.items.forEach((item: OrderItem) => {
                calculatedTotal += item.price * item.quantity
              })
              
              // Eğer hesaplanan tutar kayıtlı tutardan farklıysa, düzelt
              if (calculatedTotal !== orderWithDetails.total_amount) {
                console.log(`Sipariş ${orderWithDetails.id} tutarı düzeltildi: ${calculatedTotal} (önceki: ${orderWithDetails.total_amount})`)
                orderWithDetails.total_amount = calculatedTotal
              }
            }
            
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
            
            // Seçili masa varsa ve bu sipariş o masaya aitse, seçili siparişi güncelle
            if (selectedTable && orderWithDetails.table_id === selectedTable.id) {
              setSelectedOrder(orderWithDetails)
            }
          }
        })
    }
    
    // Sipariş güncellendi - servis edilmiş durumdan başka bir duruma
    else if (payload.eventType === 'UPDATE' && 
            (payload.old.status === 'delivered' || payload.old.status === 'ready' || payload.old.status === 'served') && 
            !(payload.new.status === 'delivered' || payload.new.status === 'ready' || payload.new.status === 'served')) {
      const updatedOrder = payload.new
      
      // Siparişi listeden çıkar
      setOrders(currentOrders => currentOrders.filter(order => order.id !== updatedOrder.id))
      
      // Eğer bu sipariş seçili ise, seçimi temizle
      if (selectedOrder && selectedOrder.id === updatedOrder.id) {
        setSelectedOrder(null)
      }
    }
    
    // Sipariş silindi
    else if (payload.eventType === 'DELETE') {
      const deletedOrder = payload.old
      if (deletedOrder) {
        setOrders(currentOrders => currentOrders.filter(order => order.id !== deletedOrder.id))
        
        // Eğer bu sipariş seçili ise, seçimi temizle
        if (selectedOrder && selectedOrder.id === deletedOrder.id) {
          setSelectedOrder(null)
        }
      }
    }
  }
  
  // Ödemeleri yükle - useCallback ile memoize edilmiş
  const loadPayments = useCallback(async () => {
    try {
      console.log('Kasiyer paneli: Ödemeler yükleniyor...')
      
      // Restaurant ID kontrolü
      if (!restaurant?.id) {
        console.log('Restaurant ID bulunamadı, ödemeler yüklenemedi')
        return []
      }
      
      // Sadece gerekli alanları seç ve son 50 ödemeyi al - performans için
      // payment_method alanı yerine method veya type kullan
      const { data, error } = await supabase
        .from('payments')
        .select('id, order_id, amount, method, type, status, created_at')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false })
        .limit(50)
      
      if (error) throw error
      
      // Veri yoksa işlemi sonlandır
      if (!data || data.length === 0) {
        console.log('Kasiyer paneli: Hiç ödeme bulunamadı')
        setPayments([])
        setTodayTotal(0)
        setCashTotal(0)
        setCardTotal(0)
        setTodayCashTotal(0)
        setTodayCardTotal(0)
        return []
      }
      
      console.log('Kasiyer paneli: Ödemeler yüklendi:', data.length)
      
      // Ödemeleri state'e kaydet
      setPayments(data)
      
      // Bugünün tarihini al
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      // Bugünkü ödemeleri filtrele - hata kontrolü ile
      const todayPayments = data.filter(payment => {
        if (!payment.created_at) return false
        try {
          // Ödeme tarihini doğru şekilde parse et
          const paymentDate = new Date(payment.created_at)
          
          // Tarih kontrolü için aynı günde olup olmadığını kontrol et
          const paymentDay = paymentDate.getDate()
          const paymentMonth = paymentDate.getMonth()
          const paymentYear = paymentDate.getFullYear()
          
          const todayDay = today.getDate()
          const todayMonth = today.getMonth()
          const todayYear = today.getFullYear()
          
          // Aynı gün, ay ve yıl ise bugünün ödemesi
          return (
            paymentDay === todayDay &&
            paymentMonth === todayMonth &&
            paymentYear === todayYear
          )
        } catch (err) {
          console.error('Ödeme tarihi dönüştürme hatası:', err, payment)
          return false
        }
      })
      
      // Performans için console.log kaldırıldı
      // console.log('Bugünkü ödemeler:', todayPayments.length, todayPayments)
      
      // Bugünkü nakit ve kart ödemelerini filtrele - hata kontrolü ile
      // payment_method alanı kaldırıldı, sadece method ve type kullan
      const todayCashPayments = todayPayments.filter(payment => {
        if (!payment) return false
        return payment.method === 'cash' || payment.type === 'cash'
      })
      
      const todayCardPayments = todayPayments.filter(payment => {
        if (!payment) return false
        return payment.method === 'card' || payment.type === 'card'
      })
      
      // Tüm zamanların nakit ve kart ödemeleri (toplam istatistikler için)
      const allCashPayments = data.filter(payment => {
        if (!payment) return false
        return payment.method === 'cash' || payment.type === 'cash'
      })
      
      const allCardPayments = data.filter(payment => {
        if (!payment) return false
        return payment.method === 'card' || payment.type === 'card'
      })
      
      // Bugünkü toplamları hesapla - hata kontrolü ile
      const todayTotalValue = todayPayments.reduce((sum, payment) => {
        if (!payment || !payment.amount) return sum
        const amount = Number(payment.amount) || 0
        return sum + amount
      }, 0)
      
      const todayCashValue = todayCashPayments.reduce((sum, payment) => {
        if (!payment || !payment.amount) return sum
        const amount = Number(payment.amount) || 0
        return sum + amount
      }, 0)
      
      const todayCardValue = todayCardPayments.reduce((sum, payment) => {
        if (!payment || !payment.amount) return sum
        const amount = Number(payment.amount) || 0
        return sum + amount
      }, 0)
      
      // Tüm zamanların toplamlarını hesapla
      const allCashValue = allCashPayments.reduce((sum, payment) => {
        if (!payment || !payment.amount) return sum
        const amount = Number(payment.amount) || 0
        return sum + amount
      }, 0)
      
      const allCardValue = allCardPayments.reduce((sum, payment) => {
        if (!payment || !payment.amount) return sum
        const amount = Number(payment.amount) || 0
        return sum + amount
      }, 0)
      
      // State'leri güncelle
      setTodayTotal(todayTotalValue)
      setCashTotal(allCashValue)
      setCardTotal(allCardValue)
      setTodayCashTotal(todayCashValue)
      setTodayCardTotal(todayCardValue)
      
      // Performans için detaylı loglama kaldırıldı
      // console.log('Günlük ciro güncellendi:', todayTotalValue)
      // console.log('Bugünkü nakit:', todayCashValue, 'Bugünkü kart:', todayCardValue)
      // console.log('Tüm nakit toplam:', allCashValue, 'Tüm kart toplam:', allCardValue)
      
      return data // Promise zinciri için dönüş değeri ekle
    } catch (err: any) {
      console.error('Ödemeler yüklenirken hata:', err)
      return [] // Hata durumunda boş dizi dön
    }
  }, [restaurant?.id]);
  
  // Masa seç
  const selectTable = async (table: Table) => {
    setSelectedTable(table)
    setShowTableDrawer(true)
    // Arka planın kaydırmasını engelle
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    
    // Sayfayı en üste kaydır - daha hızlı ve güvenilir bir şekilde
    setTimeout(() => {
      window.scrollTo({
        top: 0,
        behavior: 'auto'
      });
      
      // Ek olarak, tüm kaydırılabilir alanları sıfırla
      document.querySelectorAll('.scrollable-area, .overflow-y-auto, .overflow-auto, [data-scrollable]').forEach(el => {
        const element = el as HTMLElement;
        element.scrollTop = 0;
      });
    }, 10);
    
    try {
      // Önce sunucudan masanın güncel toplam tutarını al (güvenilir hesaplama için)
      const { data: serverTotal, error: totalError } = await supabase
        .rpc('get_table_order_total', { p_table_id: table.id })
      
      if (totalError) {
        console.error('Masa toplam tutarı hesaplanırken hata:', totalError)
        // Hata durumunda istemci tarafında hesaplamaya devam et
      }
      
      // Masaya ait TÜM siparişleri bul
      const tableOrders = orders.filter(order => order.table_id === table.id)
      
      // Masanın toplam tutarını hesapla (tüm siparişler)
      let totalTableAmount = 0
      
      // Sunucudan gelen tutarı kullan veya istemci tarafında hesapla
      if (serverTotal !== null && !isNaN(parseFloat(serverTotal))) {
        totalTableAmount = parseFloat(serverTotal)
        console.log(`Sunucudan alınan masa toplam tutarı: ${totalTableAmount}`)
      } else {
        // İstemci tarafında hesapla (yedek yöntem)
        tableOrders.forEach(order => {
          if (order.items && order.items.length > 0) {
            order.items.forEach(item => {
              // Fiyat ve miktar kontrolü
              const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || '0')
              const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || '0')
              
              if (!isNaN(price) && !isNaN(quantity)) {
                totalTableAmount += price * quantity
              }
            })
          }
        })
        console.log(`İstemci tarafında hesaplanan masa toplam tutarı: ${totalTableAmount}`)
      }
      
      if (tableOrders.length > 0) {
        // İlk siparişi seç, ama toplam tutarı tüm siparişlerin toplamı olarak ayarla
        const selectedOrder = tableOrders[0]
        
        // Siparişin total_amount değerini masanın toplam tutarı olarak ayarla
        selectedOrder.total_amount = totalTableAmount
        setSelectedOrder(selectedOrder)
        
        // Nakit ödeme için varsayılan tutarı ayarla (masanın toplam tutarı)
        setCashAmount(totalTableAmount)
      } else {
        setSelectedOrder(null)
      }
    } catch (err) {
      console.error('Masa seçilirken beklenmeyen hata:', err)
      
      // Hata durumunda basit bir şekilde devam et
      const tableOrders = orders.filter(order => order.table_id === table.id)
      if (tableOrders.length > 0) {
        setSelectedOrder(tableOrders[0])
      } else {
        setSelectedOrder(null)
      }
    }
  }
  
  // Drawer'ı kapat
  const closeTableDrawer = () => {
    setShowTableDrawer(false)
    // Arka planın kaydırmasını tekrar etkinleştir
    document.body.style.overflow = 'auto'
    document.body.style.touchAction = 'auto'
    document.documentElement.style.overscrollBehaviorY = 'auto'
  }
  
  // Ödeme al
  useEffect(() => {
    // Ödeme modalı açıldığında veya kapandığında body'nin kaydırmasını düzenle
    if (showPaymentModal) {
      document.body.style.overflow = 'hidden'
      document.body.style.touchAction = 'none'
      document.documentElement.style.overscrollBehaviorY = 'contain'
    } else {
      document.body.style.overflow = 'auto'
      document.body.style.touchAction = 'auto'
      document.documentElement.style.overscrollBehaviorY = 'auto'
    }
    
    // Component unmount olduğunda body'yi eski haline getir
    return () => {
      document.body.style.overflow = 'auto'
      document.body.style.touchAction = 'auto'
      document.documentElement.style.overscrollBehaviorY = 'auto'
    }
  }, [showPaymentModal])
  
  const processPayment = async () => {
    if (!selectedOrder || !selectedTable) return
    
    try {
      // Gerçek tutarı hesapla - tüm masadaki siparişlerin öğelerinden toplam
      let realAmount = 0
      
      // Masaya ait tüm siparişleri bul
      const tableOrders = orders.filter(order => order.table_id === selectedTable.id)
      
      // Tüm siparişlerdeki öğeleri topla
      tableOrders.forEach(order => {
        if (order.items && order.items.length > 0) {
          order.items.forEach(item => {
          const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || '0')
          const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || '0')
          
          if (!isNaN(price) && !isNaN(quantity)) {
            realAmount += price * quantity
          }
        })
      }
      })
      
      // Tüm işlemleri paralel olarak yürüt
      const updatePromises = []
      
      // 1. Ödeme kaydı kontrolü ve oluşturma
      const paymentPromise = (async () => {
        // Önce mevcut ödeme kaydını kontrol et
      const { data: existingPayments } = await supabase
        .from('payments')
          .select('id')
          .eq('order_id', selectedOrder.id)
        
      // Eğer bu sipariş için zaten ödeme varsa, yeni ödeme ekleme
        if (!(existingPayments && existingPayments.length > 0)) {
          // Yeni ödeme kaydı oluştur
          return supabase
          .from('payments')
          .insert({
            restaurant_id: restaurant?.id,
            order_id: selectedOrder.id,
              amount: realAmount,
              method: paymentMethod,
              type: paymentMethod,
              cashier_id: null,
            received_amount: paymentMethod === 'cash' ? cashAmount : realAmount,
            change_amount: paymentMethod === 'cash' ? (cashAmount - realAmount) : 0,
              status: 'completed'
            })
        }
        return { error: null }
      })()
      updatePromises.push(paymentPromise)
      
      // 2. Sipariş durumunu güncelle - tüm siparişleri güncelle
      tableOrders.forEach(order => {
        const orderPromise = supabase
        .from('orders')
        .update({ status: 'paid' })
          .eq('id', order.id)
        updatePromises.push(orderPromise)
      })
      
      // 3. Masa durumunu güncelle
      const tablePromise = supabase
        .from('tables')
        .update({ 
          status: 'empty',
          current_order_id: null
        })
        .eq('id', selectedTable.id)
      updatePromises.push(tablePromise)
      
      // 4. Sipariş öğelerini güncelle - tek seferde toplu güncelleme
      const orderItemIds = tableOrders.flatMap(order => 
        order.items ? order.items.map(item => item.id) : []
      )
      
      if (orderItemIds.length > 0) {
        const itemsPromise = supabase
              .from('order_items')
              .update({ status: 'paid' })
          .in('id', orderItemIds)
        updatePromises.push(itemsPromise)
      }
      
      // Tüm güncellemeleri paralel olarak bekle
      const results = await Promise.all(updatePromises)
      
      // Hata kontrolü
      const errors = results.filter(result => result.error)
      if (errors.length > 0) {
        console.error('Ödeme işleminde hatalar:', errors)
        throw new Error('Ödeme işlemi sırasında bazı hatalar oluştu')
      }
      
      // Yerel durumu güncelle - önce state'i temizle, sonra verileri yükle
      setShowPaymentModal(false)
      setShowTableDrawer(false)
      setSelectedTable(null)
      setSelectedOrder(null)
      
      // Sayfayı yukarı kaydır ve kaydırma ayarlarını yeniden uygula
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // Mobil cihazlarda kaydırma ayarlarını güncelle
      setTimeout(() => {
        document.querySelectorAll('.scrollable-area, .overflow-y-auto, .overflow-auto, [data-scrollable]').forEach(el => {
          const element = el as HTMLElement;
          element.style.overflowY = 'auto';
          element.style.touchAction = 'pan-y';
          element.style.overscrollBehaviorY = 'contain';
          element.style.willChange = 'transform';
          element.setAttribute('style', (element.getAttribute('style') || '') + '; -webkit-overflow-scrolling: touch;');
        });
        
        // Scroll optimizasyonunu yeniden uygula
        optimizeScroll();
      }, 100);
      
      // Toast bildirimi göster
      toast.success('Ödeme Başarıyla Alındı', {
        description: 'Ödeme işlemi tamamlandı ve masa boşaltıldı.',
        duration: 3000,
      })
      
      // Ödeme alındı sesli bildirimi çal
      playNotificationSound('payment_received')
      
      // Verileri yeniden yükle
          loadTables()
      loadOrders()
      loadPayments()
      
    } catch (paymentErr) {
      console.error('Ödeme alınırken hata:', paymentErr)
    }
  }
  
  
  
  // Masa durumuna göre renk
  const getTableStatusColor = (status: string): string => {
    switch (status) {
      case 'empty': return 'from-slate-500/80 to-slate-700/80'
      case 'active': return 'from-blue-500/80 to-blue-700/80'
      case 'ready': return 'from-green-500/80 to-green-700/80'
      case 'delivered': return 'from-orange-500/80 to-orange-700/80'
      case 'served': return 'from-purple-500/80 to-purple-700/80'
      default: return 'from-slate-500/80 to-slate-700/80'
    }
  }
  
  // Masa durumu adı
  const getTableStatusName = (status: string): string => {
    switch (status) {
      case 'empty': return 'Boş'
      case 'active': return 'Aktif'
      case 'ready': return 'Hazır'
      case 'delivered': return 'Teslim Alındı'
      case 'served': return 'Servis Edildi'
      default: return status
    }
  }
  
  
  // Alt menü öğeleri
  const menuItems = [
    { id: 'tables', icon: CreditCard, label: 'Ödemeler' },
    { id: 'payments', icon: Receipt, label: 'Geçmiş' },
    { id: 'settings', icon: Settings, label: 'Ayarlar' },
    { id: 'profile', icon: User, label: 'Profil' }
  ]
  
  
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-auto touch-pan-y">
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
      {/* Ödemeler Ekranı */}
      {activeTab === 'tables' && (
        <PageLayout 
          title="Kasiyer Paneli" 
          subtitle="Ödemeler"
          className="w-full"
          // Geri butonu artık sayfanın üst kısmında sabit olarak bulunuyor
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
            {/* İstatistikler */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard 
                label="Bugünkü Ciro" 
                value={`₺${todayTotal.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
                icon={<CreditCard size={20} className="text-white" />} 
                iconColor="bg-gradient-to-br from-green-500 to-green-700"
                subtext={`Nakit: ₺${todayCashTotal.toLocaleString('tr-TR', {minimumFractionDigits: 2})} | Kart: ₺${todayCardTotal.toLocaleString('tr-TR', {minimumFractionDigits: 2})}`}
                id="today-total"
              />
              
              <StatCard 
                label="Toplam Nakit" 
                value={`₺${cashTotal.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
                icon={<Banknote size={20} className="text-white" />} 
                iconColor="bg-gradient-to-br from-amber-500 to-amber-700"
                subtext="Tüm zamanlar"
                id="cash-total"
              />
              
              <StatCard 
                label="Toplam Kart" 
                value={`₺${cardTotal.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
                icon={<CreditCard size={20} className="text-white" />} 
                iconColor="bg-gradient-to-br from-blue-500 to-blue-700"
                subtext="Tüm zamanlar"
                id="card-total"
              />
            </div>
            
            {/* Arama */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Masa ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
              />
            </div>
            
            {/* Servis Edilmiş Masalar */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/10 flex justify-between items-center">
                <h2 className="font-semibold text-lg flex items-center">
                  <CreditCard className="mr-2 text-orange-400" size={18} />
                  Ödeme Bekleyen Masalar
                </h2>
              </div>
              
              <div className="divide-y divide-white/5">
                {/* Performans için filtreleme ve render işlemini memo'yla sarıyoruz */}
                {(() => {
                  // Her render'da filtreleme ve render işlemini memoize et
                  const filteredTables = useMemo(() => {
                    if (isLoading || tables.length === 0) return [];
                    
                    return tables.filter(table => {
                      // Sadece servis edilmiş masaları göster
                      const isServed = table.status === 'served'
                      
                      // Arama filtresi
                      const matchesSearch = !searchTerm || 
                        table.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        table.table_number.toString().includes(searchTerm)
                        
                      return isServed && matchesSearch
                    });
                  }, [tables, searchTerm, isLoading]);
                  
                  // Yükleme durumu
                  if (isLoading) {
                    return <div className="p-8 text-center text-slate-400">Yükleniyor...</div>;
                  }
                  
                  // Boş durum
                  if (tables.length === 0 || filteredTables.length === 0) {
                    return (
                      <div className="p-8 text-center text-slate-400">
                        Ödeme bekleyen masa bulunmuyor
                      </div>
                    );
                  }
                  
                  // Masaları render et
                  return filteredTables.map((table) => {
                      // Masaya ait siparişleri bul
                      const tableOrders = orders.filter(order => order.table_id === table.id)
                      
                      // Toplam tutarı hesapla - sayı olduğundan emin ol
                      let totalAmount = 0
                      
                      // Her siparişin içindeki ürünlerin fiyatlarını toplayarak gerçek tutarı hesapla
                      tableOrders.forEach(order => {
                        // Sipariş öğelerinden toplam hesapla
                        let orderTotal = 0
                        if (order.items && order.items.length > 0) {
                          order.items.forEach(item => {
                            // Fiyat ve miktar kontrolü
                            const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || '0')
                            const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || '0')
                            
                            if (!isNaN(price) && !isNaN(quantity)) {
                              const itemTotal = price * quantity
                              orderTotal += itemTotal
                            }
                          })
                          
                          // Hesaplanan tutarı her zaman kullan, kayıtlı tutara güvenme
                          // Gerçek sipariş nesnesini güncelle
                          order.total_amount = orderTotal
                        } else {
                          // Eğer items yoksa total_amount'u kullan, ama sayı olduğundan emin ol
                          orderTotal = typeof order.total_amount === 'string' 
                            ? parseFloat(order.total_amount) 
                            : (typeof order.total_amount === 'number' ? order.total_amount : 0)
                        }
                        
                        // Eğer hesaplanan tutar 0 ise ve sipariş öğeleri varsa, bu bir hatadır
                        // Bu durumda veritabanındaki değeri kullanmayı dene
                        if (orderTotal === 0 && order.items && order.items.length > 0) {
                          // Veritabanından gelen değeri kullan
                          const dbTotal = typeof order.total_amount === 'number' ? 
                            order.total_amount : 
                            (typeof order.total_amount === 'string' ? parseFloat(order.total_amount) : 0);
                          
                          // Eğer veritabanındaki değer de 0 değilse, onu kullan
                          if (dbTotal > 0) {
                            orderTotal = dbTotal;
                          } else {
                            // Son çare: Ürün fiyatlarını manuel olarak topla
                            order.items.forEach(item => {
                              if (item.product) {
                                const productPrice = typeof item.product.price === 'number' ? 
                                  item.product.price : parseFloat(item.product.price || '0');
                                const itemQty = typeof item.quantity === 'number' ? 
                                  item.quantity : parseFloat(item.quantity || '0');
                                  
                                if (!isNaN(productPrice) && !isNaN(itemQty)) {
                                  orderTotal += productPrice * itemQty;
                                }
                              }
                            });
                          }
                          
                          // Düzeltilmiş değeri kaydet
                          order.total_amount = orderTotal;
                        }
                        
                        if (!isNaN(orderTotal)) {
                          totalAmount += orderTotal
                        }
                      })
                      
                      return (
                        <div 
                          key={table.id} 
                          className={`p-4 hover:bg-white/5 cursor-pointer ${
                            selectedTable?.id === table.id ? 'bg-white/10' : ''
                          }`}
                          onClick={() => selectTable(table)}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center">
                              <div className={`h-10 w-10 rounded-full bg-gradient-to-br ${getTableStatusColor(table.status)} flex items-center justify-center mr-3 text-white font-bold`}>
                                {table.table_number}
                              </div>
                              <div>
                                <p className="font-medium">{table.name}</p>
                                <div className="flex items-center gap-2 text-xs text-slate-400">
                                  <StatusBadge 
                                    status="warning" 
                                    text={getTableStatusName(table.status)} 
                                  />
                                  <span>•</span>
                                  <span>{tableOrders.length} Sipariş</span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-4">
                              <div className="text-right">
                                <p className="text-xs text-slate-400">Toplam</p>
                                <p className="font-semibold text-lg">₺{totalAmount.toLocaleString()}</p>
                              </div>
                              
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={<ArrowRight size={16} />}
                              >
                                <span className="sr-only">Detay</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      )
                    });
                })()}
              </div>
            </div>
            
            {/* Sağdan Açılan Masa Detay Drawer */}
            {showTableDrawer && selectedTable && selectedOrder && (
              <div className="fixed inset-0 z-50 flex justify-end" style={{touchAction: "none"}}>
                {/* Arka plan overlay - tıklandığında drawer'ı kapatır */}
                <div 
                  className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
                  onClick={closeTableDrawer}
                />
                
                {/* Sağdan açılan drawer - hızlı açılma için tween animasyonu */}
                <motion.div 
                  className="relative w-full max-w-md bg-gradient-to-br from-slate-900 to-slate-950 h-full overflow-y-auto shadow-xl border-l border-white/10"
                  style={{touchAction: "pan-y", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch"}}
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'tween', duration: 0.1, ease: 'easeOut' }}
                  ref={ref => {
                    // Açıldığında otomatik olarak üst kısma scroll
                    if (ref) {
                      setTimeout(() => {
                        ref.scrollTo(0, 0);
                      }, 50);
                    }
                  }}
                >
                  {/* Drawer header */}
                  <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`h-12 w-12 rounded-full bg-gradient-to-br ${getTableStatusColor(selectedTable.status)} flex items-center justify-center mr-3 text-white font-bold text-xl`}>
                          {selectedTable.table_number}
                        </div>
                        <div>
                          <p className="font-semibold text-lg text-white">{selectedTable.name}</p>
                          <div className="flex items-center gap-2 text-sm text-slate-300">
                            <span>{selectedOrder.waiter?.full_name || 'Garson'}</span>
                            <span>•</span>
                            <Clock size={14} className="mr-1" />
                            <span>{new Date(selectedOrder.created_at).toLocaleTimeString('tr-TR')}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Printer size={16} />}
                          onClick={() => console.log('Fiş yazdırma devre dışı')}
                        >
                          Fiş
                        </Button>
                        
                        <button 
                          onClick={closeTableDrawer}
                          className="p-2 rounded-full hover:bg-white/10 text-white"
                        >
                          <X size={24} />
                        </button>
                      </div>
                    </div>
                    
                    {/* Toplam tutar ve ödeme butonları */}
                    <div className="mt-4 p-3 bg-slate-800/50 rounded-xl border border-white/10">
                      <div className="flex justify-between items-center mb-3">
                        <p className="text-lg font-semibold text-white">Toplam Tutar</p>
                        <p className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">
                          {(() => {
                            // Masaya ait TÜM siparişleri bul
                            const tableOrders = orders.filter(order => selectedTable && order.table_id === selectedTable.id);
                            
                            // Masanın toplam tutarını hesapla (tüm siparişler)
                            let totalTableAmount = 0;
                            
                            tableOrders.forEach(order => {
                              if (order.items && order.items.length > 0) {
                                order.items.forEach(item => {
                                  // Fiyat ve miktar kontrolü
                                  const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || '0');
                                  const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || '0');
                                  
                                  if (!isNaN(price) && !isNaN(quantity)) {
                                    totalTableAmount += price * quantity;
                                  }
                                });
                              }
                            });
                            
                            // Masanın toplam tutarını döndür
                            return `₺${totalTableAmount.toLocaleString()}`;
                          })()}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setPaymentMethod('cash')
                            setShowPaymentModal(true)
                            
                            // Ödeme yöntemi seçildiğinde ekranı otomatik olarak yukarı kaydır
                            setTimeout(() => {
                              window.scrollTo({
                                top: 0,
                                behavior: 'auto'
                              });
                              
                              // Tüm kaydırılabilir alanları sıfırla
                              document.querySelectorAll('.scrollable-area, .overflow-y-auto, .overflow-auto, [data-scrollable]').forEach(el => {
                                const element = el as HTMLElement;
                                element.scrollTop = 0;
                              });
                            }, 10);
                          }}
                          icon={<Banknote size={18} />}
                          className="py-2"
                        >
                          Nakit Ödeme
                        </Button>
                        
                        <Button
                          variant="primary"
                          onClick={() => {
                            setPaymentMethod('card')
                            setShowPaymentModal(true)
                            
                            // Ödeme yöntemi seçildiğinde ekranı otomatik olarak yukarı kaydır
                            setTimeout(() => {
                              window.scrollTo({
                                top: 0,
                                behavior: 'auto'
                              });
                              
                              // Tüm kaydırılabilir alanları sıfırla
                              document.querySelectorAll('.scrollable-area, .overflow-y-auto, .overflow-auto, [data-scrollable]').forEach(el => {
                                const element = el as HTMLElement;
                                element.scrollTop = 0;
                              });
                            }, 10);
                          }}
                          icon={<CreditCard size={18} />}
                          className="py-2"
                        >
                          Kart Ödeme
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  {/* Drawer content */}
                  <div className="p-4 pb-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-white">Sipariş Detayı</h3>
                    </div>
                    
                    <div className="space-y-4 mb-6">
                      {(() => {
                        // Masaya ait TÜM siparişleri bul
                        const tableOrders = orders.filter(order => selectedTable && order.table_id === selectedTable.id);
                        
                        // Tüm siparişlerin öğelerini birleştir
                        const allOrderItems: any[] = [];
                        tableOrders.forEach(order => {
                          if (order.items && order.items.length > 0) {
                            order.items.forEach(item => {
                              allOrderItems.push({
                                ...item,
                                order_id: order.id // Hangi siparişe ait olduğunu takip etmek için
                              });
                            });
                          }
                        });
                        
                        // Performans için console.log kaldırıldı
                        // console.log('Masadaki tüm sipariş öğeleri:', allOrderItems);
                        
                        // Tüm öğeleri göster
                        return allOrderItems.map((item) => (
                        <div key={item.id} className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                          <div className="flex justify-between">
                            <div className="flex items-start">
                              <div className="bg-indigo-600/40 text-white font-medium rounded-lg w-8 h-8 flex items-center justify-center mr-3">
                                {item.quantity}
                              </div>
                              <div>
                                  <p className="font-medium text-white">{item.product?.name || item.product_name}</p>
                                {item.options && (
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {(() => {
                                      // options string veya array olabilir, kontrol et ve dönüştür
                                      let optionsArray = [];
                                      
                                      try {
                                        if (typeof item.options === 'string') {
                                          // JSON string ise parse et
                                          const parsed = JSON.parse(item.options);
                                          optionsArray = Array.isArray(parsed) ? parsed : [];
                                        } else if (Array.isArray(item.options)) {
                                          // Zaten array ise doğrudan kullan
                                          optionsArray = item.options;
                                        }
                                      } catch (error) {
                                        console.error('Options parse hatası:', error);
                                        return null;
                                      }
                                      
                                      return optionsArray.length > 0 ? (
                                          optionsArray.map((option: any, index: number) => {
                                            // Eğer option bir nesne ise (string değilse)
                                            if (typeof option === 'object' && option !== null) {
                                              // Nesneyi string'e çevir
                                              const optionText = option.option_name 
                                                ? `${option.option_name}: ${option.option_value}${option.price_addition ? ` (+${option.price_addition}₺)` : ''}`
                                                : JSON.stringify(option);
                                                
                                              return (
                                                <span 
                                                  key={index} 
                                                  className="inline-block px-2 py-1 bg-indigo-600/30 text-indigo-300 text-xs rounded-md mr-1 mb-1"
                                                >
                                                  {optionText}
                                                </span>
                                              );
                                            }
                                            
                                            // Eğer option bir string ise
                                            return (
                                              <span 
                                                key={index} 
                                                className="inline-block px-2 py-1 bg-indigo-600/30 text-indigo-300 text-xs rounded-md mr-1 mb-1"
                                              >
                                                {String(option)}
                                              </span>
                                            );
                                          })
                                      ) : null;
                                    })()}
                                  </div>
                                )}
                                {item.notes && (
                                  <p className="text-xs text-amber-400 mt-2">
                                    Not: {item.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="bg-gradient-to-r from-indigo-600/30 to-purple-600/30 px-3 py-1 rounded-lg">
                                <span className="text-white font-medium">
                                  ₺{(item.price * item.quantity).toFixed(2)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1">₺{item.price.toFixed(2)} x {item.quantity}</p>
                            </div>
                          </div>
                        </div>
                        ));
                      })()}
                    </div>
                  </div>
                  
                </motion.div>
              </div>
            )}
            
            {/* Ödeme Modalı */}
            {showPaymentModal && selectedOrder && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-start justify-center z-50 pt-4 px-4" style={{touchAction: "none"}}>
                <motion.div 
                  className="w-full max-w-md max-h-[90vh] overflow-y-auto scrollable-area mt-4" 
                  style={{
                    touchAction: "pan-y", 
                    overscrollBehavior: "contain", 
                    WebkitOverflowScrolling: "touch",
                    willChange: "transform",
                    backfaceVisibility: "hidden",
                    marginTop: "10px"
                  }}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ type: 'tween', duration: 0.1, ease: 'easeOut' }}
                  data-scrollable="true"
                  ref={ref => {
                    // Açıldığında üst kısma scroll - daha güvenilir ve hızlı
                    if (ref) {
                      // Anında scroll
                      ref.scrollTop = 0;
                      
                      // Gecikmeli scroll (ek güvenlik için)
                      setTimeout(() => {
                        ref.scrollTop = 0;
                        
                        // Sayfayı da en üste kaydır
                        window.scrollTo({
                          top: 0,
                          behavior: 'auto'
                        });
                      }, 10);
                    }
                  }}
                >
                  <Card className="w-full">
                  <CardHeader>
                    <h2 className="text-xl font-semibold">
                      {paymentMethod === 'cash' ? 'Nakit Ödeme' : 'Kart Ödeme'}
                    </h2>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-slate-400">Toplam Tutar</p>
                      <p className="text-2xl font-semibold">
                        {(() => {
                          // Masaya ait TÜM siparişleri bul
                          const tableOrders = orders.filter(order => selectedTable && order.table_id === selectedTable.id);
                          
                          // Masanın toplam tutarını hesapla (tüm siparişler)
                          let totalTableAmount = 0;
                          
                          tableOrders.forEach(order => {
                            if (order.items && order.items.length > 0) {
                              order.items.forEach(item => {
                                // Fiyat ve miktar kontrolü
                                const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || '0');
                                const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || '0');
                                
                                if (!isNaN(price) && !isNaN(quantity)) {
                                  totalTableAmount += price * quantity;
                                }
                              });
                            }
                          });
                          
                          console.log(`Ödeme modalında toplam tutar hesaplandı (tüm siparişler): ${totalTableAmount}`);
                          
                          // Masanın toplam tutarını döndür
                          return `₺${totalTableAmount.toLocaleString()}`;
                        })()}
                      </p>
                    </div>
                    
                    {paymentMethod === 'cash' && (
                      <>
                        <div>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {[100, 200, 300, 500, 1000].map((amount) => (
                              <button
                                key={amount}
                                onClick={() => setCashAmount(amount)}
                                className="px-3 py-2 bg-gradient-to-r from-indigo-600/40 to-purple-600/40 rounded-lg border border-indigo-500/30 text-white hover:bg-indigo-600/50 transition-colors"
                              >
                                ₺{amount}
                              </button>
                            ))}
                          </div>
                          <label className="text-sm text-slate-400 block mb-1">
                            Alınan Tutar
                          </label>
                          <input
                            type="number"
                            value={cashAmount}
                            onChange={(e) => setCashAmount(Number(e.target.value))}
                            className="w-full pl-4 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                          />
                        </div>
                        
                        <div>
                          <p className="text-sm text-slate-400">Para Üstü</p>
                          <p className="text-xl font-semibold text-green-400">
                            ₺0
                          </p>
                        </div>
                      </>
                    )}
                  </CardContent>
                  
                  <CardFooter className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setShowPaymentModal(false)}
                    >
                      İptal
                    </Button>
                    
                    <Button
                      variant="success"
                      onClick={processPayment}
                      disabled={false}
                      icon={<CheckCircle size={18} />}
                    >
                      Ödemeyi Tamamla
                    </Button>
                  </CardFooter>
                  </Card>
                </motion.div>
              </div>
            )}
          </AnimatedSection>
        </PageLayout>
      )}
      
      {/* Ödeme Geçmişi */}
      {activeTab === 'payments' && (
        <PageLayout 
          title="Kasiyer Paneli" 
          subtitle="Ödeme Geçmişi"
          className="w-full"
          showBackButton={user?.role === 'admin'}
          backTo="/dashboard"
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
                <h2 className="text-xl font-semibold">Son Ödemeler</h2>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Ödeme geçmişi burada görüntülenecek.</p>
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
    </div>
  )
}

// React.memo ile sararak gereksiz yeniden render'ları önlüyoruz
export default React.memo(CashierPanel);