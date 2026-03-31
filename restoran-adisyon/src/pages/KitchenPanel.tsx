import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { 
  CheckCircle, 
  Clock, 
  Bell,
  ChefHat,
  ArrowLeft
} from 'lucide-react'
import { 
  PageLayout, 
  Card, 
  CardContent, 
  CardHeader, 
  Button,
  Grid
} from '../components/ui/Layouts'
import { playNotificationSound, showInAppNotification, setUserRole } from '../utils/audioNotifications'
import GlobalNotificationPopup from '../components/GlobalNotificationPopup'

// Sipariş tipi
interface Order {
  id: string
  restaurant_id: string
  table_id: string
  waiter_id: string
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'served' | 'paid'
  created_at: string
  updated_at?: string
  total_amount: number
  notes?: string | null
  table?: {
    id: string
    name: string
    table_number: number
  }
  waiter?: {
    id: string
    full_name?: string
  }
  items: OrderItem[]
}

// Sipariş öğesi tipi
interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'served' | 'paid'
  notes?: string | null
  options?: string[] | string | null  // String (JSON) veya dizi olabilir
  product_name: string
  product?: {
    name: string
    description?: string
    price: number
  }
}

export function KitchenPanel() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [notifications, setNotifications] = useState<{id: string; message: string; time: string}[]>([])
  
  // Mobil scroll optimizasyonu için
  useEffect(() => {
    // Mobile için scroll performansını iyileştir
    document.body.classList.add('mobile-optimized');
    
    // Performans iyileştirmeleri için bileşen render'ı sırasında
    document.documentElement.style.scrollBehavior = 'auto';
    document.documentElement.style.overscrollBehaviorY = 'auto';
    
    // Mobil görünüm için scroll performans ayarları
    document.body.style.willChange = 'scroll-position';
    document.body.style.backfaceVisibility = 'hidden';
    document.body.style.touchAction = 'pan-y';
    document.body.style.overflowY = 'auto';
    
    // Daha agresif scroll optimizasyonları
    document.documentElement.style.overflow = 'auto';
    document.documentElement.style.overscrollBehavior = 'contain';
    document.documentElement.setAttribute('style', document.documentElement.getAttribute('style') + '; -webkit-overflow-scrolling: touch !important;');
    document.body.setAttribute('style', document.body.getAttribute('style') + '; -webkit-overflow-scrolling: touch !important;');
    
    // Tüm scrollable elementleri optimize et
    const scrollableElements = document.querySelectorAll('.overflow-auto, .overflow-y-auto, [data-scrollable]');
    scrollableElements.forEach(element => {
      if (element instanceof HTMLElement) {
        element.style.overflowY = 'auto';
        element.style.touchAction = 'pan-y';
        element.style.overscrollBehaviorY = 'contain';
        element.style.willChange = 'transform';
        element.style.webkitBackfaceVisibility = 'hidden';
        element.setAttribute('style', element.getAttribute('style') + '; -webkit-overflow-scrolling: touch !important;');
      }
    });
    
    // Mobil için özel CSS değişkenleri
    document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    
    // Mobil cihazlarda viewport yüksekliğini düzelt (iOS için)
    const fixMobileHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
      
      // Yeniden boyutlandırma sırasında scroll optimizasyonlarını tekrar uygula
      const scrollableElements = document.querySelectorAll('.overflow-auto, .overflow-y-auto, [data-scrollable]');
      scrollableElements.forEach(element => {
        if (element instanceof HTMLElement) {
          element.style.overflowY = 'auto';
          element.style.touchAction = 'pan-y';
          element.style.overscrollBehaviorY = 'contain';
          element.setAttribute('style', element.getAttribute('style') + '; -webkit-overflow-scrolling: touch !important;');
        }
      });
    };
    
    window.addEventListener('resize', fixMobileHeight);
    
    // Yeni sipariş geldiğinde sayfayı en üste kaydır
    const handleNewOrder = () => {
      window.scrollTo({
        top: 0,
        behavior: 'auto'
      });
    };
    
    // Sipariş geldiğinde scroll'u en üste al
    document.addEventListener('new-order', handleNewOrder);
    
    return () => {
      document.body.classList.remove('mobile-optimized');
      document.documentElement.style.scrollBehavior = '';
      document.documentElement.style.overscrollBehaviorY = '';
      document.body.style.willChange = '';
      document.body.style.backfaceVisibility = '';
      document.body.style.touchAction = '';
      document.body.style.overflowY = '';
      document.documentElement.style.removeProperty('--app-height');
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
      window.removeEventListener('resize', fixMobileHeight);
      document.removeEventListener('new-order', handleNewOrder);
    };
  }, []);
  
  const { restaurant } = useAuthStore()
  
  useEffect(() => {
    // Kullanıcı rolünü ayarla - Mutfak paneli
    setUserRole('kitchen');
    
    if (restaurant?.id) {
      // Android'de bildirimleri istemiyoruz, çünkü çökmeye sebep oluyor
      console.log('Android platformunda bildirim izinleri atlandı.');
      
      // İlk yüklemede siparişleri getir
      loadOrders()
      
      // 30 saniyede bir siparişleri otomatik yenile
      const refreshInterval = setInterval(() => {
        loadOrders()
      }, 30000)
      
      // Realtime aboneliği
      const ordersSubscription = supabase
        .channel('orders-channel-all-kitchen')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'orders',
          filter: `restaurant_id=eq.${restaurant.id}`
        }, (payload) => {
          // Yeni sipariş geldiğinde bildirim ve ses çal
          if (payload.eventType === 'INSERT' && payload.new.status === 'pending') {
            
            // Sipariş bilgilerini al
            const tableId = payload.new.table_id
            
            // Masa bilgisini bul
            supabase
              .from('tables')
              .select('table_number, name')
              .eq('id', tableId)
              .single()
              .then(({ data: table, error }) => {
                if (!error && table) {
                  // Bildirim ekle
                  const notification = {
                    id: `notification-${Date.now()}`,
                    message: `Masa ${table.table_number} - Yeni sipariş geldi!`,
                    time: 'Yeni'
                  }
                  setNotifications(prev => [notification, ...prev])
                  
                  // Uygulama içi bildirim göster
                  showInAppNotification('new_order', table.table_number);
                  
                  // Sesli bildirim çal
                  playNotificationSound('new_order')
                }
              })
          }
          
          // Anlık güncelleme için özel fonksiyonu çağır
          handleRealtimeOrderUpdate(payload);
        })
        .subscribe()
        
      return () => {
        // Interval'i temizle
        clearInterval(refreshInterval)
        
        // Realtime aboneliğini temizle
        supabase.removeChannel(ordersSubscription)
      }
    }
  }, [restaurant?.id])
  
  // Siparişleri yükle - düzeltilmiş
  const loadOrders = async () => {
    try {
      // Yükleme durumunu ayarla
      setIsLoading(true)
      
      // Siparişleri çek
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          table:tables(id, name, table_number),
          waiter:users(id, full_name),
          items:order_items(
            id, 
            product_id, 
            quantity, 
            status, 
            notes,
            options,
            product_name,
            product:products(*)
          )
        `)
        .eq('restaurant_id', restaurant?.id)
        .in('status', ['pending', 'preparing'])
        .order('created_at', { ascending: false })
      
      if (error) throw error
      
      // Siparişleri güncelle
      setOrders(data || [])
      
      // Debug amaçlı
      console.log('Mutfak siparişleri yüklendi:', data?.length || 0, 'adet sipariş var')
      
    } catch (err: any) {
      console.error('Siparişler yüklenirken hata:', err)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Anlık sipariş güncelleme fonksiyonu - Realtime için (düzeltilmiş)
  const handleRealtimeOrderUpdate = (payload: any) => {
    // Yeni sipariş eklendi
    if (payload.eventType === 'INSERT') {
      // Yeni sipariş bilgilerini al
      const newOrder = payload.new
      
      // Eğer sipariş pending veya preparing durumundaysa
      if (newOrder && (newOrder.status === 'pending' || newOrder.status === 'preparing')) {
        console.log('Yeni sipariş algılandı, ID:', newOrder.id)
        
        // Masa ve garson bilgilerini almak için ek sorgu yap
        supabase
          .from('orders')
          .select(`
            *,
            table:tables(id, name, table_number),
            waiter:users(id, full_name),
            items:order_items(
              id, 
              product_id, 
              quantity, 
              status, 
              notes,
              options,
              product_name,
              product:products(*)
            )
          `)
          .eq('id', newOrder.id)
          .single()
          .then(({ data: orderWithDetails, error }) => {
            if (!error && orderWithDetails) {
              console.log('Yeni sipariş detayları alındı:', orderWithDetails.id)
              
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
            } else if (error) {
              console.error('Yeni sipariş detayları alınırken hata:', error)
              
              // Hata durumunda siparişleri yeniden yükle
              loadOrders()
            }
          })
      } else {
        console.log('Yeni sipariş algılandı ama durumu uygun değil:', newOrder.status)
      }
    }
    
    // Sipariş güncellendi
    else if (payload.eventType === 'UPDATE') {
      const updatedOrder = payload.new
      
      // Eğer sipariş artık pending veya preparing değilse listeden çıkar
      if (updatedOrder && updatedOrder.status !== 'pending' && updatedOrder.status !== 'preparing') {
        setOrders(currentOrders => currentOrders.filter(order => order.id !== updatedOrder.id))
      }
      // Eğer hala pending veya preparing ise güncelle
      else if (updatedOrder && (updatedOrder.status === 'pending' || updatedOrder.status === 'preparing')) {
        // Masa ve garson bilgilerini almak için ek sorgu yap
        supabase
          .from('orders')
          .select(`
            *,
            table:tables(id, name, table_number),
            waiter:users(id, full_name),
            items:order_items(
              id, 
              product_id, 
              quantity, 
              status, 
              notes,
              options,
              product_name,
              product:products(*)
            )
          `)
          .eq('id', updatedOrder.id)
          .single()
          .then(({ data: orderWithDetails, error }) => {
            if (!error && orderWithDetails) {
              // Mevcut siparişleri güncelle
              setOrders(currentOrders => 
                currentOrders.map(order => 
                  order.id === orderWithDetails.id ? orderWithDetails : order
                )
              )
            }
          })
      }
    }
    
    // Sipariş silindi
    else if (payload.eventType === 'DELETE') {
      const deletedOrder = payload.old
      if (deletedOrder) {
        setOrders(currentOrders => currentOrders.filter(order => order.id !== deletedOrder.id))
      }
    }
  }
  
  // Sipariş durumunu güncelle - ekran yenilenmeden
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      // Önce mevcut siparişi kontrol et
      const { data: currentOrder, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      
      if (fetchError) {
        throw new Error(`Sipariş bulunamadı: ${fetchError.message}`);
      }
      
      console.log('Mevcut sipariş:', currentOrder);
      console.log('Mevcut sipariş durumu:', currentOrder?.status);
      console.log('Yeni durum:', newStatus);
      
      // Geçerli durumlar: 'pending', 'preparing', 'ready', 'delivered', 'served', 'paid'
      // Veritabanında check constraint var, geçersiz değer göndermemeliyiz
      if (!['pending', 'preparing', 'ready', 'delivered', 'served', 'paid'].includes(newStatus)) {
        throw new Error(`Geçersiz sipariş durumu: ${newStatus}`);
      }
      
      // Sipariş durumunu güncelle - API'yi detaylı logla
      console.log(`Sipariş güncelleniyor: ID=${orderId}, status=${newStatus}`);
      
      // Direkt güncelleme yap - RPC çalışmıyor
      const { data, error: updateError } = await supabase
        .from('orders')
        .update({
          status: newStatus
        })
        .eq('id', orderId);
      
      console.log('Sipariş güncelleme yanıtı:', { data, error: updateError });
      
      if (updateError) throw updateError;
      
      // Önce yerel state'i güncelle - ekran yenilenmeden
      setOrders(prevOrders => {
        return prevOrders.map(order => {
          if (order.id === orderId) {
            return {
              ...order,
              status: newStatus as "pending" | "preparing" | "ready" | "delivered" | "served" | "paid"
            };
          }
          return order;
        });
      });
      
      // Eğer sipariş hazır olarak işaretlendiyse, ilgili masayı da hazır olarak işaretle
      if (newStatus === 'ready') {
        try {
          // Doğrudan masa ID'sini kullan, sorgu yapmadan
          const tableId = currentOrder.table_id;
          
          // Güvenlik kontrolü
          if (!tableId || typeof tableId !== 'string') {
            console.error('Geçersiz masa ID:', tableId);
            return;
          }
          
          console.log('Masa güncelleniyor, ID:', tableId);
          
          // Masa durumunu güncelle - RPC kullan, restoran ID'si ile
          const { data: updateResult, error: rpcError } = await supabase
            .rpc('update_table_status', { 
              p_table_id: tableId,
              p_status: 'ready',
              p_restaurant_id: restaurant?.id
            });
            
          if (rpcError) {
            console.error('RPC ile masa durumu güncellenirken hata:', rpcError);
            
            // Alternatif olarak direkt güncelleme dene - restoran ID kontrolü ile
            const { error: directError } = await supabase
              .from('tables')
              .update({
                status: 'ready'
              })
              .eq('id', tableId)
              .eq('restaurant_id', restaurant?.id);
              
            if (directError) {
              console.error('Direkt güncelleme ile masa durumu güncellenirken hata:', directError);
            } else {
              console.log('Masa durumu direkt güncelleme ile başarıyla güncellendi');
            }
          } else {
            console.log('Masa durumu RPC ile başarıyla güncellendi:', updateResult);
          }
        } catch (err) {
          console.error('Masa durumu güncellenirken beklenmeyen hata:', err);
        }
        
        // Sesli bildirim çal
        playNotificationSound('order_ready');
      }
      
    } catch (err: any) {
      console.error('Sipariş durumu güncellenirken hata:', err);
      alert(`Sipariş durumu güncellenemedi: ${err.message}`);
    }
  }
  
  // Sipariş öğesi durumunu güncelle - performans iyileştirmeli
  const updateOrderItemStatus = async (itemId: string, newStatus: string) => {
    try {
      // Önce öğeyi güncelle
      const { error: itemUpdateError } = await supabase
        .from('order_items')
        .update({ status: newStatus })
        .eq('id', itemId);
      
      if (itemUpdateError) {
        throw itemUpdateError;
      }
      
      // Siparişteki tüm öğeleri kontrol et
      const { data: item } = await supabase
        .from('order_items')
        .select('order_id')
        .eq('id', itemId)
        .single();
      
      if (!item) return;
      
      const orderId = item.order_id;
      
      // Bu siparişteki tüm öğeleri getir
      const { data: items } = await supabase
        .from('order_items')
        .select('id, status')
        .eq('order_id', orderId);
      
      if (!items || items.length === 0) return;
      
      // Tüm öğeler "ready" ise, sipariş durumunu "ready" olarak güncelle
      const allReady = items.every(item => item.status === 'ready');
      
      if (allReady) {
        // Siparişin hangi masada olduğunu bul
        const { data: order } = await supabase
          .from('orders')
          .select('table_id')
          .eq('id', orderId)
          .single();
        
        if (!order) return;
        
        // Sipariş ve masa durumunu "ready" olarak güncelle - tek bir işlemde
        await Promise.all([
          // Sipariş durumunu güncelle
          supabase
            .from('orders')
            .update({ status: 'ready' })
            .eq('id', orderId),
            
          // Masa durumunu güncelle
          supabase
            .rpc('update_table_status', { 
              p_table_id: order.table_id,
              p_status: 'ready',
              p_restaurant_id: restaurant?.id
            })
        ]);
        
        // Sesli bildirim çal
        playNotificationSound('order_ready');
      }
      
      // Yerel state'i güncelle - tam yeniden yükleme yerine
      setOrders(prevOrders => {
        return prevOrders.map(order => {
          if (order.id === orderId) {
            // Sipariş öğesini güncelle
            const updatedItems = order.items.map(item => 
              item.id === itemId ? { ...item, status: newStatus as "pending" | "preparing" | "ready" | "delivered" | "served" | "paid" } : item
            );
            
            // Tüm öğeler hazırsa, sipariş durumunu da güncelle
            const updatedStatus = allReady ? 'ready' : order.status;
            
            return {
              ...order,
              status: updatedStatus,
              items: updatedItems
            };
          }
          return order;
        });
      });
      
      // Eğer tüm öğeler hazırsa ve sipariş hazır durumuna geçtiyse
      // artık yeniden yükleme yapmıyoruz, state güncellemesi yeterli
      if (allReady) {
        console.log('Tüm öğeler hazır, sipariş hazır durumuna geçti');
        // Sesli bildirim çal
        playNotificationSound('order_ready');
      }
      
    } catch (err: any) {
      console.error('Sipariş öğesi durumu güncellenirken hata:', err);
    }
  }
  
  // Sipariş durumuna göre renk sınıfı
  const getStatusColorClass = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-orange-500/20 text-orange-500 border-orange-500/30'
      case 'preparing': return 'bg-blue-500/20 text-blue-500 border-blue-500/30'
      case 'ready': return 'bg-green-500/20 text-green-500 border-green-500/30'
      default: return 'bg-slate-500/20 text-slate-500 border-slate-500/30'
    }
  }
  
  // Sipariş durumuna göre metin
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Bekliyor'
      case 'preparing': return 'Hazırlanıyor'
      case 'ready': return 'Hazır'
      case 'delivered': return 'Teslim Alındı'
      case 'served': return 'Servis Edildi'
      case 'paid': return 'Ödendi'
      default: return status
    }
  }
  
  // Tarih formatla
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }
  
  // Sipariş süresi hesapla
  const getOrderTime = (dateString: string) => {
    const orderDate = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - orderDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return 'Şimdi'
    return `${diffMins} dk`
  }
  
  return (
    <>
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
        <PageLayout 
          title="Mutfak Paneli" 
          subtitle="Sipariş Takibi"
          className="w-full scrollable-area"
          rightContent={
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                icon={<Bell />}
                onClick={() => {
                  console.log('Bildirimler');
                  // Sayfayı en üste kaydır
                  window.scrollTo({
                    top: 0,
                    behavior: 'auto'
                  });
                }}
              >
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
                <span className="sr-only">Bildirimler</span>
              </Button>
            </div>
          }
        >
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : orders.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <ChefHat size={48} className="text-slate-400 mb-4" />
                <h3 className="text-xl font-semibold text-slate-300">Bekleyen Sipariş Yok</h3>
                <p className="text-slate-400 mt-2">Şu anda hazırlanması gereken sipariş bulunmuyor.</p>
              </CardContent>
            </Card>
          ) : (
            <Grid className="grid-cols-1 lg:grid-cols-2 gap-4">
              {orders.map(order => (
                <Card key={order.id} className="border border-white/10">
                  <CardHeader className="flex flex-row justify-between items-center">
                    <div>
                      <h3 className="text-lg font-semibold flex items-center">
                        Masa {order.table?.table_number} - {order.table?.name}
                      </h3>
                      <div className="flex items-center space-x-3 mt-1 text-sm text-slate-400">
                        <span className="flex items-center">
                          <Clock size={14} className="mr-1" />
                          {formatDate(order.created_at)} ({getOrderTime(order.created_at)})
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusColorClass(order.status)}`}>
                          {getStatusText(order.status)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2">
                      {order.status === 'pending' && (
                        <Button 
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            updateOrderStatus(order.id, 'preparing');
                            // Sayfayı en üste kaydır
                            window.scrollTo({
                              top: 0,
                              behavior: 'auto'
                            });
                          }}
                        >
                          Hazırlanıyor
                        </Button>
                      )}
                      
                      {order.status === 'preparing' && (
                        <Button 
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            updateOrderStatus(order.id, 'ready');
                            // Sayfayı en üste kaydır
                            window.scrollTo({
                              top: 0,
                              behavior: 'auto'
                            });
                          }}
                          icon={<CheckCircle size={16} />}
                        >
                          Hazır
                        </Button>
                      )}
                      
                      {/* Hazır butonuna basıldığında sipariş hazır olarak işaretlenecek ve listeden kaldırılacak */}
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <div className="space-y-3">
                      {order.items.map(item => (
                        <div 
                          key={item.id} 
                          className={`p-3 rounded-lg border ${
                            item.status === 'ready' 
                              ? 'border-green-500/30 bg-green-500/10' 
                              : 'border-white/10 bg-white/5'
                          }`}
                        >
                          <div className="flex justify-between">
                            <div className="flex-1">
                              <div className="flex items-center">
                                <span className="font-medium">{item.quantity}x</span>
                                <span className="ml-2">{item.product?.name || item.product_name}</span>
                              </div>
                              
                              {item.notes && (
                                <p className="text-xs text-amber-400 mt-1">Not: {item.notes}</p>
                              )}
                              
                              {/* Ürün açıklaması */}
                              {item.product?.description && (
                                <p className="text-xs text-slate-300 mt-1">{item.product.description}</p>
                              )}
                              
                              {/* Seçenekleri göster */}
                              {item.options && (
                                <div className="flex flex-wrap gap-1 mt-1">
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
                                      optionsArray.map((option, index) => {
                                        // Eğer option bir nesne ise (örn: {option_name, option_value, price_addition})
                                        if (option && typeof option === 'object') {
                                          return (
                                            <span 
                                              key={index} 
                                              className="inline-block px-2 py-1 bg-indigo-600/30 text-indigo-300 text-xs rounded-md"
                                            >
                                              {option.option_name ? `${option.option_name}: ${option.option_value || ''}` : JSON.stringify(option)}
                                            </span>
                                          );
                                        }
                                        // String ise doğrudan göster
                                        return (
                                          <span 
                                            key={index} 
                                            className="inline-block px-2 py-1 bg-indigo-600/30 text-indigo-300 text-xs rounded-md"
                                          >
                                            {String(option)}
                                          </span>
                                        );
                                      })
                                    ) : null;
                                  })()}
                                </div>
                              )}
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {item.status !== 'ready' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    updateOrderItemStatus(item.id, 'ready');
                                    // Sayfayı en üste kaydır
                                    window.scrollTo({
                                      top: 0,
                                      behavior: 'auto'
                                    });
                                  }}
                                  icon={<CheckCircle size={14} />}
                                  className="text-green-500 hover:bg-green-500/20"
                                >
                                  Hazır
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {order.notes && (
                      <div className="mt-3 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10">
                        <p className="text-sm text-amber-400">
                          <span className="font-medium">Sipariş Notu:</span> {order.notes}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Grid>
          )}
        </PageLayout>
      </div>
    </>
  )
}