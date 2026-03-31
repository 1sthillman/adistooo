import { useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Search, X, Plus, Minus, Trash2, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { playNotificationSound } from '../utils/audioNotifications'
import { toast } from 'sonner'

// Tip tanımlamaları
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

interface Category {
  id: string
  name: string
  restaurant_id: string
  type: 'product' | 'table'
}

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

interface OrderItem {
  id: string
  product: Product
  quantity: number
  note?: string
  price: number
  selectedOptions?: string[] // Seçilen seçenekler
}

export function OrderModal({ 
  showOrderModal, 
  selectedTable, 
  setShowOrderModal, 
  products, 
  productCategories, 
  getStatusName,
  onSubmitOrder,
  onTableStatusChange,
  onTableTransferComplete,
  tables
}: { 
  showOrderModal: boolean
  selectedTable: Table | null
  setShowOrderModal: (show: boolean) => void
  products: Product[]
  productCategories: Category[]
  getStatusName: (status: string) => string
  onSubmitOrder: (tableId: string, items: OrderItem[], note: string) => Promise<void>
  onTableStatusChange?: (tableId: string, newStatus: string) => Promise<void>
  onTableTransferComplete?: () => void // Masa değiştirme tamamlandığında çağrılacak callback
  tables?: Table[]
}) {
  const [selectedProductCategory, setSelectedProductCategory] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [orderNote, setOrderNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Masa değiştirme işlemi için state'ler - hook sırası değişmemeli
  const [showTableTransferModal, setShowTableTransferModal] = useState(false)
  const [selectedTargetTableId, setSelectedTargetTableId] = useState<string | null>(null)
  
  // Ürün filtreleme - useMemo ile optimize edildi
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesCategory = !selectedProductCategory || 
        product.category_id === selectedProductCategory || 
        (product.category && product.category?.name === productCategories.find(c => c.id === selectedProductCategory)?.name);
      
      const matchesSearch = !searchTerm || 
        product.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedProductCategory, productCategories, searchTerm])
  
  // Seçenekleri göster ve seç
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [tempSelectedOptions, setTempSelectedOptions] = useState<string[]>([]);
  
  // Ürün ekleme - useCallback ile optimize edildi
  const addProductToOrder = useCallback((product: Product) => {
    // Eğer ürünün seçenekleri varsa, seçenek modalını aç
    if (product.options && product.options.length > 0) {
      setCurrentProduct(product);
      setTempSelectedOptions([]);
      setShowOptionsModal(true);
      return;
    }
    
    // Seçenek yoksa normal ekleme işlemi yap
    const existingItem = orderItems.find(item => item.product.id === product.id);
    
    if (existingItem) {
      // Mevcut ürünü güncelle
      setOrderItems(prevItems => prevItems.map(item => 
        item.product.id === product.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
      
      // Sepete eklendi bildirimi göster
      toast.success(`${product.name} sepete eklendi`, {
        duration: 1500,
        position: 'bottom-center',
        className: 'bg-indigo-600 text-white',
        icon: <Plus size={16} />,
      });
      
      // Bildirim sesi çal
      playNotificationSound('add_to_cart');
    } else {
      // Yeni ürün ekle
      const newItem: OrderItem = {
        id: `temp-${Date.now()}`,
        product,
        quantity: 1,
        price: product.price, // Birim fiyat olarak ürün fiyatı kullanılır
        selectedOptions: [] // Boş seçenekler dizisi
      };
      setOrderItems(prevItems => [...prevItems, newItem]);
      
      // Sepete eklendi bildirimi göster
      toast.success(`${product.name} sepete eklendi`, {
        duration: 1500,
        position: 'bottom-center',
        className: 'bg-indigo-600 text-white',
        icon: <Plus size={16} />,
      });
      
      // Bildirim sesi çal
      playNotificationSound('add_to_cart');
    }
  }, [orderItems]);
  
  // Seçeneklerle ürün ekleme
  const addProductWithOptions = useCallback(() => {
    if (!currentProduct) return;
    
    const existingItem = orderItems.find(item => 
      item.product.id === currentProduct.id && 
      JSON.stringify(item.selectedOptions?.sort()) === JSON.stringify(tempSelectedOptions.sort())
    );
    
    if (existingItem) {
      // Aynı seçeneklerle mevcut ürünü güncelle
      setOrderItems(prevItems => prevItems.map(item => 
        (item.product.id === currentProduct.id && 
         JSON.stringify(item.selectedOptions?.sort()) === JSON.stringify(tempSelectedOptions.sort()))
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
      
      // Seçenekli ürün eklendi bildirimi
      toast.success(`${currentProduct.name} sepete eklendi`, {
        duration: 1500,
        position: 'bottom-center',
        className: 'bg-indigo-600 text-white',
        icon: <Plus size={16} />,
      });
      
      // Bildirim sesi çal
      playNotificationSound('add_to_cart');
    } else {
      // Yeni ürün ekle
      const newItem: OrderItem = {
        id: `temp-${Date.now()}`,
        product: currentProduct,
        quantity: 1,
        price: currentProduct.price,
        selectedOptions: tempSelectedOptions
      };
      setOrderItems(prevItems => [...prevItems, newItem]);
      
      // Seçenekli ürün eklendi bildirimi
      toast.success(`${currentProduct.name} sepete eklendi`, {
        duration: 1500,
        position: 'bottom-center',
        className: 'bg-indigo-600 text-white',
        icon: <Plus size={16} />,
      });
      
      // Bildirim sesi çal
      playNotificationSound('add_to_cart');
    }
    
    // Modalı kapat
    setShowOptionsModal(false);
    setCurrentProduct(null);
  }, [currentProduct, orderItems, tempSelectedOptions]);
  
  // Ürün miktarını azaltma - useCallback ile optimize edildi
  const decreaseQuantity = useCallback((itemId: string) => {
    const item = orderItems.find(item => item.product.id === itemId);
    
    if (item && item.quantity > 1) {
      setOrderItems(prevItems => prevItems.map(item => 
        item.product.id === itemId 
          ? { ...item, quantity: item.quantity - 1 } 
          : item
      ));
    } else {
      // Miktar 1 ise ürünü kaldır
      setOrderItems(prevItems => prevItems.filter(item => item.product.id !== itemId));
    }
  }, [orderItems]);
  
  // Ürün miktarını artırma - useCallback ile optimize edildi
  const increaseQuantity = useCallback((itemId: string) => {
    setOrderItems(prevItems => prevItems.map(item => 
      item.product.id === itemId 
        ? { ...item, quantity: item.quantity + 1 } 
        : item
    ));
  }, []);
  
  // Ürünü kaldırma - useCallback ile optimize edildi
  const removeItem = useCallback((itemId: string) => {
    setOrderItems(prevItems => prevItems.filter(item => item.product.id !== itemId));
  }, []);
  
  // Ürün notu ekleme - useCallback ile optimize edildi
  const addItemNote = useCallback((itemId: string, note: string) => {
    setOrderItems(prevItems => prevItems.map(item => 
      item.product.id === itemId 
        ? { ...item, note } 
        : item
    ));
  }, []);
  
  // Masa durumuna göre farklı işlem türleri
  const isEmptyTable = selectedTable?.status === 'empty';
  const isOccupiedTable = selectedTable?.status === 'active';
  const isReadyTable = selectedTable?.status === 'ready';
  const isDeliveredTable = selectedTable?.status === 'delivered';
  const isServedTable = selectedTable?.status === 'served';
  
  // Toplam fiyat hesaplama - useMemo ile optimize edildi
  const totalPrice = useMemo(() => {
    return orderItems.reduce((total, item) => total + (item.product.price * item.quantity), 0);
  }, [orderItems])
  
  // Siparişi gönderme - useCallback ile optimize edildi
  const handleSubmitOrder = useCallback(async () => {
    if (orderItems.length === 0 || !selectedTable) return
    
    try {
      setIsSubmitting(true)
      await onSubmitOrder(selectedTable.id, orderItems, orderNote)
      setOrderItems([])
      setOrderNote('')
      setShowOrderModal(false)
    } catch (error) {
      console.error('Sipariş gönderilirken hata oluştu:', error)
    } finally {
      setIsSubmitting(false)
    }
  }, [orderItems, orderNote, onSubmitOrder, selectedTable, setShowOrderModal])

  // Masa durumunu güncelleme - useCallback ile optimize edildi
  const handleStatusChange = useCallback(async (newStatus: string) => {
    if (onTableStatusChange && selectedTable) {
      try {
        setIsSubmitting(true);
        await onTableStatusChange(selectedTable.id, newStatus);
        setShowOrderModal(false);
      } catch (error) {
        console.error(`Masa durumu ${newStatus} olarak güncellenirken hata:`, error);
        toast.error('İşlem Başarısız', {
          description: `Masa durumu güncellenirken hata oluştu: ${error}`,
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  }, [onTableStatusChange, selectedTable, setShowOrderModal]);
  
  // Masa değiştirme işlemi için fonksiyonlar
  
  // Masa değiştirme işlemini başlat - useCallback ile optimize edildi
  const handleTableTransfer = useCallback(() => {
    setShowTableTransferModal(true);
    // Boş masaları getirmek için bir fonksiyon çağrılabilir
  }, []);
  
        // Masa değiştirme işlemini tamamla - useCallback ile optimize edildi
      const completeTableTransfer = useCallback(async () => {
        if (!selectedTargetTableId) {
          toast.error('Hedef masa seçilmedi', {
            description: 'Lütfen siparişi taşımak istediğiniz masayı seçin.',
          });
          return;
        }
        
        try {
          setIsSubmitting(true);
          
          // Masa değiştirme işlemi
          if (onTableStatusChange && selectedTable) {
            // Hedef masayı ve mevcut masa bilgilerini al
            const targetTable = tables?.find(t => t.id === selectedTargetTableId);
            if (!targetTable) {
              throw new Error('Hedef masa bulunamadı');
            }
            
            // Supabase zaten import edildi, kontrol kaldırıldı
            
            try {
              // RPC fonksiyonu ile tüm siparişleri tek seferde taşı
              console.log(`Masa ${selectedTable.table_number}'den Masa ${targetTable.table_number}'e sipariş taşıma işlemi başlatılıyor...`);
              
              // Restaurant ID'yi al - localStorage'dan
              const restaurantId = localStorage.getItem('current_restaurant_id');
              
              if (!restaurantId) {
                console.error('Restaurant ID localStorage\'da bulunamadı, alternatif yöntem deneniyor...');
                
                // Alternatif olarak session'dan almayı dene
                const { data: restaurantData } = await supabase.auth.getSession();
                const sessionRestaurantId = restaurantData?.session?.user?.user_metadata?.restaurant_id;
                
                if (!sessionRestaurantId) {
                  // Eğer hala bulunamadıysa ve selectedTable varsa, onun restaurant_id'sini kullan
                  if (selectedTable && selectedTable.restaurant_id) {
                    console.log('Restaurant ID masa bilgisinden alındı:', selectedTable.restaurant_id);
                    const tableRestaurantId = selectedTable.restaurant_id;
                    
                    // RPC çağrısı için restaurant ID'yi kullan
                    const { data: transferResult, error: transferError } = await supabase
                      .rpc('transfer_table_orders', {
                        p_source_table_id: selectedTable.id,
                        p_target_table_id: selectedTargetTableId,
                        p_restaurant_id: tableRestaurantId
                      });
                      
                    if (transferError) {
                      throw new Error(`Masa taşıma işlemi başarısız: ${transferError.message}`);
                    }
                    
                    console.log('Masa taşıma işlemi başarılı (masa ID kullanılarak):', transferResult);
                    
                    // Taşınan siparişlerin toplam tutarlarını güncelle
                    const { data: transferredOrders, error: ordersError } = await supabase
                      .from('orders')
                      .select('id')
                      .eq('table_id', selectedTargetTableId);
                      
                    if (ordersError) {
                      console.error('Taşınan siparişler alınamadı:', ordersError);
                    } else if (transferredOrders && transferredOrders.length > 0) {
                      console.log(`${transferredOrders.length} adet sipariş taşındı, toplam tutarları güncelleniyor...`);
                      
                      // Her siparişin toplam tutarını güncelle
                      for (const order of transferredOrders) {
                        try {
                          const { data: totalAmount, error: totalError } = await supabase
                            .rpc('update_order_total_amount', {
                              p_order_id: order.id
                            });
                            
                          if (totalError) {
                            console.error(`Sipariş ${order.id} toplam tutarı güncellenirken hata:`, totalError);
                          } else {
                            console.log(`Sipariş ${order.id} toplam tutarı güncellendi: ${totalAmount}`);
                          }
                        } catch (totalErr) {
                          console.error(`Toplam tutar hesaplama hatası:`, totalErr);
                        }
                      }
                    }
                    
                    // Garson panelini yenilemek için callback fonksiyonunu çağır
                    if (onTableTransferComplete) {
                      onTableTransferComplete();
                    }
                    
                    // Modern toast bildirimi göster ve ses çal
                    toast.success('Masa Taşındı!', {
                      description: `Masa ${selectedTable.table_number} boşaltıldı ve sipariş Masa ${targetTable.table_number} numaralı masaya taşındı.`,
                      duration: 5000,
                    });
                    playNotificationSound('table_transfer');
                    
                    // Modalları kapat
                    setShowTableTransferModal(false);
                    setShowOrderModal(false);
                    return;
                  } else {
                    throw new Error('Restaurant ID bulunamadı');
                  }
                }
                
                console.log('Restaurant ID session\'dan alındı:', sessionRestaurantId);
                
                // RPC çağrısı için session'dan alınan restaurant ID'yi kullan
                const { data: transferResult, error: transferError } = await supabase
                  .rpc('transfer_table_orders', {
                    p_source_table_id: selectedTable.id,
                    p_target_table_id: selectedTargetTableId,
                    p_restaurant_id: sessionRestaurantId
                  });
                  
                if (transferError) {
                  throw new Error(`Masa taşıma işlemi başarısız: ${transferError.message}`);
                }
                
                console.log('Masa taşıma işlemi başarılı (session ID kullanılarak):', transferResult);
                
                // Taşınan siparişlerin toplam tutarlarını güncelle
                const { data: transferredOrders, error: ordersError } = await supabase
                  .from('orders')
                  .select('id')
                  .eq('table_id', selectedTargetTableId);
                  
                if (ordersError) {
                  console.error('Taşınan siparişler alınamadı:', ordersError);
                } else if (transferredOrders && transferredOrders.length > 0) {
                  console.log(`${transferredOrders.length} adet sipariş taşındı, toplam tutarları güncelleniyor...`);
                  
                  // Her siparişin toplam tutarını güncelle
                  for (const order of transferredOrders) {
                    try {
                      const { data: totalAmount, error: totalError } = await supabase
                        .rpc('update_order_total_amount', {
                          p_order_id: order.id
                        });
                        
                      if (totalError) {
                        console.error(`Sipariş ${order.id} toplam tutarı güncellenirken hata:`, totalError);
                      } else {
                        console.log(`Sipariş ${order.id} toplam tutarı güncellendi: ${totalAmount}`);
                      }
                    } catch (totalErr) {
                      console.error(`Toplam tutar hesaplama hatası:`, totalErr);
                    }
                  }
                }
                
                // Garson panelini yenilemek için callback fonksiyonunu çağır
                if (onTableTransferComplete) {
                  onTableTransferComplete();
                }
                
                // Modern toast bildirimi göster ve ses çal
                toast.success('Masa Taşındı!', {
                  description: `Masa ${selectedTable.table_number} boşaltıldı ve sipariş Masa ${targetTable.table_number} numaralı masaya taşındı.`,
                  duration: 5000,
                });
                playNotificationSound('table_transfer');
                
                // Modalları kapat
                setShowTableTransferModal(false);
                setShowOrderModal(false);
                return;
              }
              
              console.log('Restaurant ID localStorage\'dan alındı:', restaurantId);
              
              // Doğrudan masanın restaurant_id'sini de kontrol et
              const actualRestaurantId = selectedTable.restaurant_id || restaurantId;
              console.log('Kullanılacak restaurant ID:', actualRestaurantId);
              
              try {
                const { data: transferResult, error: transferError } = await supabase
                  .rpc('transfer_table_orders', {
                    p_source_table_id: selectedTable.id,
                    p_target_table_id: selectedTargetTableId,
                    p_restaurant_id: actualRestaurantId
                  });
                  
                if (transferError) {
                  console.error('RPC ile masa taşıma hatası:', transferError);
                  throw transferError;
                }
                
                console.log('Masa taşıma işlemi başarılı (localStorage ID kullanılarak):', transferResult);
              } catch (rpcError) {
                console.error('RPC ile masa taşıma hatası (alternatif yöntem deneniyor):', rpcError);
                
                // Alternatif yöntem: Doğrudan SQL sorguları ile taşıma işlemi
                try {
                  // 1. Tüm siparişleri taşı
                  const { error: updateOrdersError } = await supabase
                    .from('orders')
                    .update({ table_id: selectedTargetTableId })
                    .eq('table_id', selectedTable.id);
                    
                  if (updateOrdersError) {
                    throw new Error(`Siparişler taşınırken hata: ${updateOrdersError.message}`);
                  }
                  
                  // 2. Hedef masayı güncelle
                  const { error: updateTargetError } = await supabase
                    .from('tables')
                    .update({ 
                      status: selectedTable.status,
                      current_order_id: selectedTable.current_order_id 
                    })
                    .eq('id', selectedTargetTableId);
                    
                  if (updateTargetError) {
                    throw new Error(`Hedef masa güncellenirken hata: ${updateTargetError.message}`);
                  }
                  
                  // 3. Kaynak masayı boşalt
                  const { error: updateSourceError } = await supabase
                    .from('tables')
                    .update({ 
                      status: 'empty',
                      current_order_id: null
                    })
                    .eq('id', selectedTable.id);
                    
                  if (updateSourceError) {
                    throw new Error(`Kaynak masa boşaltılırken hata: ${updateSourceError.message}`);
                  }
                  
                  console.log('Masa taşıma işlemi başarılı (alternatif yöntem ile)');
                } catch (directError) {
                  console.error('Alternatif masa taşıma hatası:', directError);
                  throw directError;
                }
              }
              
              // Taşınan siparişlerin toplam tutarlarını güncelle
              const { data: tasinanSiparisler, error: siparisHatasi } = await supabase
                .from('orders')
                .select('id')
                .eq('table_id', selectedTargetTableId);
                
              if (siparisHatasi) {
                console.error('Taşınan siparişler alınamadı:', siparisHatasi);
              } else if (tasinanSiparisler && tasinanSiparisler.length > 0) {
                console.log(`${tasinanSiparisler.length} adet sipariş taşındı, toplam tutarları güncelleniyor...`);
                
                // Her siparişin toplam tutarını güncelle
                for (const order of tasinanSiparisler) {
                  try {
                    const { data: totalAmount, error: totalError } = await supabase
                      .rpc('update_order_total_amount', {
                        p_order_id: order.id
                      });
                      
                    if (totalError) {
                      console.error(`Sipariş ${order.id} toplam tutarı güncellenirken hata:`, totalError);
                    } else {
                      console.log(`Sipariş ${order.id} toplam tutarı güncellendi: ${totalAmount}`);
                    }
                  } catch (totalErr) {
                    console.error(`Toplam tutar hesaplama hatası:`, totalErr);
                  }
                }
              }
              
              // Garson panelini yenilemek için callback fonksiyonunu çağır
              if (onTableTransferComplete) {
                onTableTransferComplete();
              }
              
              // Modern toast bildirimi göster ve ses çal
              const tasinanSiparisSayisi = tasinanSiparisler?.length || 0;
              toast.success('Masa Taşındı!', {
                description: `Masa ${selectedTable.table_number} boşaltıldı ve ${tasinanSiparisSayisi} adet sipariş Masa ${targetTable.table_number} numaralı masaya taşındı.`,
                duration: 5000,
              });
              playNotificationSound('table_transfer');
              
              // Modalları kapat
              setShowTableTransferModal(false);
              setShowOrderModal(false);
            } catch (rpcError) {
              console.error('RPC ile masa taşıma hatası:', rpcError);
              throw rpcError;
            }
        
        // Realtime güncelleme tetiklemek için manuel bir sinyal gönder
        // Bu, diğer panellerin hemen güncellenmesini sağlayacak
        try {
          // Masa değişikliğini bildirmek için özel bir güncelleme yap
          // Paralel işlem ile performansı artır
          await Promise.all([
            supabase
              .from('tables')
              .update({ 
                last_updated: new Date().toISOString() 
              })
              .eq('id', selectedTargetTableId),
            
            // Kaynak masayı da güncelle
            supabase
              .from('tables')
              .update({ 
                last_updated: new Date().toISOString() 
              })
              .eq('id', selectedTable.id)
          ]);
        } catch (signalError) {
          console.log('Güncelleme sinyali gönderilirken hata:', signalError);
          // Bu hata kritik değil, işleme devam et
        }
        
        setShowTableTransferModal(false);
        setShowOrderModal(false);
      }
    } catch (error) {
      console.error('Masa değiştirme hatası:', error);
      toast.error('Masa Değiştirme Başarısız', {
        description: `Masa değiştirilemedi: ${error}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [onTableStatusChange, onTableTransferComplete, selectedTable, selectedTargetTableId, setShowOrderModal, setShowTableTransferModal, tables]);

  // Erken dönüş kontrolü - tüm hook'lardan sonra
  if (!showOrderModal || !selectedTable) {
    return null;
  }
  
  return (
    <motion.div 
      className="fixed inset-0 z-50 flex justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
    >
      {/* Ürün Seçenekleri Modal - Daha küçük ve modern tasarım */}
      {showOptionsModal && currentProduct && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowOptionsModal(false)}></div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="relative w-full max-w-xs bg-gradient-to-br from-slate-800/95 to-slate-900/95 rounded-xl border border-indigo-500/20 shadow-xl overflow-hidden backdrop-blur-md"
          >
            <div className="flex justify-between items-center p-3 border-b border-indigo-500/20 bg-gradient-to-r from-indigo-900/40 to-slate-800/40">
              <h2 className="text-base font-medium text-white">{currentProduct.name}</h2>
              <button 
                onClick={() => setShowOptionsModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white"
              >
                <X size={16} />
              </button>
            </div>
            
            <div className="p-3">
              <p className="text-xs text-slate-300 mb-2">Seçenekler:</p>
              
              <div className="grid grid-cols-2 gap-2 mb-4">
                {currentProduct.options?.map((option, index) => (
                  <div 
                    key={index} 
                    className={`p-2 rounded-lg border cursor-pointer transition-all ${
                      tempSelectedOptions.includes(option) 
                        ? 'border-indigo-500 bg-indigo-500/20' 
                        : 'border-white/10 hover:bg-white/5'
                    }`}
                    onClick={() => {
                      if (tempSelectedOptions.includes(option)) {
                        setTempSelectedOptions(prev => prev.filter(o => o !== option));
                      } else {
                        setTempSelectedOptions(prev => [...prev, option]);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-white text-sm">{option}</span>
                      {tempSelectedOptions.includes(option) && (
                        <div className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center">
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M10 3L4.5 8.5L2 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setShowOptionsModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-white/20 text-white text-sm hover:bg-white/10 transition-colors"
                >
                  İptal
                </button>
                
                <button
                  onClick={addProductWithOptions}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm"
                >
                  Ekle
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Masa Değiştirme Modal - soldan açılacak şekilde değiştirildi */}
      {showTableTransferModal && (
        <div className="fixed inset-0 z-60 flex">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowTableTransferModal(false)}></div>
          <motion.div 
            initial={{ x: '-100%', y: 0 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.1, ease: 'easeOut' }}
            className="relative w-full max-w-xs bg-gradient-to-br from-slate-800/95 to-slate-900/95 h-full border-r border-indigo-500/20 shadow-xl overflow-auto backdrop-blur-md"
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
            <div className="flex justify-between items-center p-3 border-b border-indigo-500/20 bg-gradient-to-r from-indigo-900/40 to-slate-800/40">
              <h2 className="text-base font-medium text-white">Masa Değiştir</h2>
              <button 
                onClick={() => setShowTableTransferModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white"
              >
                <X size={16} />
              </button>
            </div>
            
            <div className="p-4 pt-6 flex flex-col h-full">
              <p className="text-sm text-slate-300 mb-4 px-2">Lütfen siparişi taşımak istediğiniz boş masayı seçin:</p>
              
              <div className="overflow-y-auto flex-grow mb-6">
                <div className="grid grid-cols-2 gap-3 px-2">
                  {/* Boş masaları listele */}
                  {(tables || [])  
                    .filter(table => table.status === 'empty')
                    .map(table => (
                      <button
                        key={table.id}
                        onClick={() => setSelectedTargetTableId(table.id)}
                        className={`p-4 rounded-xl border transition-all duration-150 ${
                          selectedTargetTableId === table.id 
                            ? 'border-blue-500 bg-blue-500/20 scale-105' 
                            : 'border-white/10 hover:bg-white/5'
                        }`}
                      >
                        <div className="text-xl font-bold text-white">{table.table_number}</div>
                        <div className="text-sm text-slate-300 mt-1">{table.name}</div>
                      </button>
                    ))
                  }
                  
                  {(tables || []).filter(table => table.status === 'empty').length === 0 && (
                    <div className="col-span-2 p-6 text-center text-slate-400 border border-white/10 rounded-lg">
                      Boş masa bulunamadı
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex justify-between space-x-3 mt-auto px-2 pt-4 border-t border-white/10">
                <button
                  onClick={() => setShowTableTransferModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl border border-white/20 text-white hover:bg-white/10 transition-colors"
                >
                  İptal
                </button>
                
                <button
                  onClick={completeTableTransfer}
                  disabled={!selectedTargetTableId || isSubmitting}
                  className={`flex-1 px-4 py-3 rounded-xl flex items-center justify-center ${
                    !selectedTargetTableId || isSubmitting 
                      ? 'bg-slate-700 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-blue-500 to-blue-700'
                  } text-white`}
                >
                  {isSubmitting ? 'Taşınıyor...' : (
                    <>
                      Taşı <ArrowRight size={16} className="ml-1" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      {/* Arka plan overlay - tıklandığında drawer'ı kapatır */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
        onClick={() => setShowOrderModal(false)}
      />
      
      {/* Sağdan açılan drawer - hızlandırılmış ve yukarıdan başlaması sağlandı */}
      <motion.div 
        initial={{ x: '100%', y: 0 }}
        animate={{ x: 0, y: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.1, ease: 'easeOut' }} 
        className="relative w-full max-w-md bg-gradient-to-br from-slate-900 to-slate-950 h-full overflow-auto shadow-xl border-l border-white/10"
        style={{
          touchAction: "pan-y",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch"
        }}
        ref={ref => {
          // Panel açıldığında içeriği en üste scroll et
          if (ref) {
            setTimeout(() => {
              ref.scrollTo(0, 0);
              // Ekranı da en üste kaydır
              window.scrollTo({ top: 0, behavior: 'auto' });
            }, 50);
          }
        }}
      >
        <div className="flex justify-between items-center p-4 border-b border-white/10 bg-gradient-to-r from-indigo-900 via-violet-800 to-purple-800 relative">
          {/* Logo ekleme */}
          <div className="absolute top-0 right-0 w-full h-full opacity-10 flex items-center justify-end overflow-hidden">
            <img src="./logo.png" alt="ADİSTOW" className="h-32 -mt-4 -mr-4" />
          </div>
          
          <div className="flex items-center">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full w-10 h-10 flex items-center justify-center mr-3 shadow-lg">
              <span className="font-bold text-white">{selectedTable?.table_number}</span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white flex items-center">
                {selectedTable?.name}
              </h2>
              <div className="text-xs text-white/70 font-medium">
                <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
                  {getStatusName(selectedTable?.status || 'empty')}
                </span>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setShowOrderModal(false)}
            className="p-2 rounded-full hover:bg-white/20 text-white z-10"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-4 max-h-[70vh] overflow-y-auto">
          
          {/* Kategori filtreleme - modern bir tasarımla */}
          <div className="mb-6 overflow-x-auto pb-1 no-scrollbar">
            <div className="flex space-x-2 px-1 py-1 snap-x snap-mandatory">
              <button
                onClick={() => setSelectedProductCategory(null)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap flex-shrink-0 transition-all duration-200 snap-start shadow-md ${
                  !selectedProductCategory
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white scale-105'
                    : 'bg-gray-800/80 border border-white/10 text-white hover:bg-gray-700/80'
                }`}
              >
                Tüm Ürünler
              </button>
              
              {productCategories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedProductCategory(category.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap flex-shrink-0 transition-all duration-200 snap-start shadow-md ${
                    selectedProductCategory === category.id
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white scale-105'
                      : 'bg-gray-800/80 border border-white/10 text-white hover:bg-gray-700/80'
                  }`}
                >
                  <span className="truncate max-w-[120px] block">{category.name}</span>
                </button>
              ))}
            </div>
          </div>
          
          {/* Ürün Arama - modern tasarım */}
          <div className="relative mb-6">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="text-indigo-400" size={18} />
            </div>
            <input
              type="text"
              placeholder="Ürün ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-3 pl-11 pr-4 rounded-xl bg-slate-800/80 border border-indigo-500/30 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-md transition-all"
            />
          </div>
          
          {/* Ürün Listesi */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-4">
            {filteredProducts.length === 0 ? (
              <div className="col-span-2 sm:col-span-3 md:col-span-4 text-center py-6 text-slate-400">
                {searchTerm ? 'Arama kriterine uygun ürün bulunamadı' : 'Ürün bulunamadı'}
              </div>
            ) : (
              filteredProducts.map((product) => (
                <motion.div 
                  key={product.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="bg-gradient-to-br from-purple-600/80 to-blue-700/80 rounded-xl overflow-hidden cursor-pointer border border-white/10 hover:border-white/20 transition-colors shadow-lg"
                  onClick={() => addProductToOrder(product)}
                >
                  {product.image_url && (
                    <div className="h-24 w-full overflow-hidden">
                      <img 
                        src={product.image_url} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  <div className="p-3">
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-base truncate mr-2 text-white">{product.name}</h3>
                      <div className="text-amber-300 font-bold whitespace-nowrap">₺{product.price.toFixed(2)}</div>
                    </div>
                    
                    {product.description && (
                      <p className="mt-1 text-xs text-white/80 line-clamp-2">{product.description}</p>
                    )}
                    
                    <div className="mt-2 flex items-center justify-between">
                      {(product.category_id || product.category) && (
                        <div className="inline-block px-2 py-1 bg-white/10 backdrop-blur-sm rounded-md text-xs font-medium text-white/90 border border-white/10">
                          {product.category_id 
                            ? (productCategories.find(c => c.id === product.category_id)?.name || 'Kategori')
                            : (product.category?.name || 'Kategori')
                          }
                        </div>
                      )}
                      
                      <div className="text-xs text-white/80 font-medium flex items-center">
                        <Plus size={12} className="mr-1" />
                        Ekle
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
          
          {/* Sipariş Özeti - modern tasarım */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-xl p-5 mb-4 border border-indigo-500/20 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg text-white flex items-center">
                <div className="w-2 h-8 bg-gradient-to-b from-indigo-500 to-purple-600 rounded-full mr-3"></div>
                Sipariş Özeti
              </h3>
              {orderItems.length > 0 && (
                <span className="text-xs font-medium bg-indigo-600 text-white px-2 py-1 rounded-full">
                  {orderItems.length} Ürün
                </span>
              )}
            </div>
            
            {orderItems.length === 0 ? (
              <div className="text-center py-6 px-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-indigo-900/50 flex items-center justify-center mb-3">
                    <Plus size={24} className="text-indigo-400 opacity-70" />
                  </div>
                  <p className="text-white font-medium mb-1">Sepetiniz Boş</p>
                  <p className="text-sm text-white/60">Sipariş oluşturmak için ürün ekleyin</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {orderItems.map((item) => (
                  <motion.div 
                    key={item.product.id} 
                    className="flex items-center justify-between bg-gradient-to-br from-indigo-900/20 to-purple-900/20 p-4 rounded-xl border border-indigo-500/30 shadow-md"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <div className="bg-indigo-600/40 text-white font-medium rounded-lg w-8 h-8 flex items-center justify-center mr-2">
                            {item.quantity}
                          </div>
                          <span className="font-medium text-white">{item.product.name}</span>
                        </div>
                        <div className="bg-gradient-to-r from-indigo-600/30 to-purple-600/30 px-3 py-1 rounded-lg">
                          <span className="text-white font-medium">
                            ₺{(item.product.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                      
                      {item.note && (
                        <p className="text-xs text-slate-300 mt-1">Not: {item.note}</p>
                      )}
                      
                      {/* Seçilen seçenekleri göster */}
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedOptions.map((option, index) => (
                            <span 
                              key={index} 
                              className="inline-block px-2 py-1 bg-indigo-600/30 text-indigo-300 text-xs rounded-md"
                            >
                              {option}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      {/* Not ekleme inputu - modern tasarım */}
                      <div className="relative mt-2">
                        <input
                          type="text"
                          placeholder="Ürün notu ekle..."
                          value={item.note || ''}
                          onChange={(e) => addItemNote(item.product.id, e.target.value)}
                          className="w-full px-3 py-2.5 bg-slate-900/70 border border-indigo-500/20 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/40 transition-all shadow-sm"
                        />
                      </div>
                    </div>
                    
                    <div className="flex items-center ml-4">
                      <div className="flex items-center bg-gradient-to-r from-indigo-900/40 to-purple-900/40 rounded-lg border border-indigo-500/30 overflow-hidden shadow-sm">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation()
                            decreaseQuantity(item.product.id)
                          }}
                          className="h-9 w-9 flex items-center justify-center hover:bg-indigo-700/30 transition-all"
                        >
                          <Minus size={15} className="text-indigo-400" />
                        </button>
                        
                        <span className="h-9 min-w-[36px] flex items-center justify-center text-sm font-medium text-white">
                          {item.quantity}
                        </span>
                        
                        <button 
                          onClick={(e) => {
                            e.stopPropagation()
                            increaseQuantity(item.product.id)
                          }}
                          className="h-9 w-9 flex items-center justify-center hover:bg-indigo-700/30 transition-all"
                        >
                          <Plus size={15} className="text-indigo-400" />
                        </button>
                      </div>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation()
                          removeItem(item.product.id)
                        }}
                        className="ml-2 h-9 w-9 flex items-center justify-center bg-gradient-to-r from-red-900/30 to-red-700/30 hover:from-red-900/40 hover:to-red-700/40 text-red-400 rounded-lg border border-red-500/30 transition-all shadow-sm"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </motion.div>
                ))}
                
                <div className="flex justify-between items-center pt-4 border-t border-indigo-500/20 mt-4">
                  <span className="font-bold text-lg text-white">Toplam</span>
                  <span className="font-bold text-lg bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">₺{totalPrice.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
          
          {/* Not Ekleme - modern tasarım */}
          <div className="mb-6">
            <label className="flex items-center text-sm font-medium mb-2 text-white">
              <div className="w-1.5 h-6 bg-gradient-to-b from-purple-500 to-indigo-500 rounded-full mr-2"></div>
              Sipariş Notu
            </label>
            <textarea
              placeholder="Sipariş için genel not ekleyin..."
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              className="w-full px-4 py-3 bg-gradient-to-br from-slate-900 to-indigo-950/80 border border-indigo-500/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/40 min-h-[100px] shadow-md transition-all"
            />
          </div>
        </div>
        
        <div className="flex justify-end space-x-4 p-5 border-t border-indigo-500/20 bg-gradient-to-r from-slate-950 to-indigo-950">
          <button
            onClick={() => setShowOrderModal(false)}
            className="px-6 py-3 rounded-xl border border-indigo-500/30 text-white hover:bg-indigo-900/20 transition-all shadow-md font-medium"
            disabled={isSubmitting}
          >
            İptal
          </button>
          
          {/* Masa durumuna göre butonlar */}
          {isEmptyTable && (
            <motion.button
              onClick={handleSubmitOrder}
              disabled={orderItems.length === 0 || isSubmitting}
              whileHover={orderItems.length > 0 && !isSubmitting ? { scale: 1.03 } : {}}
              whileTap={orderItems.length > 0 && !isSubmitting ? { scale: 0.97 } : {}}
              className={`px-6 py-3 rounded-xl text-white font-medium flex items-center shadow-lg ${
                orderItems.length === 0 || isSubmitting
                  ? 'bg-gray-800/70 cursor-not-allowed opacity-70'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500'
              }`}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Gönderiliyor...
                </>
              ) : (
                'Siparişi Gönder'
              )}
            </motion.button>
          )}
          
          {isReadyTable && (
            <motion.button
              onClick={() => handleStatusChange('delivered')}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-5 py-3 rounded-xl text-white font-medium bg-gradient-to-r from-orange-500 to-orange-700 shadow-lg"
            >
              Teslim Aldım
            </motion.button>
          )}
          
          {isDeliveredTable && (
            <motion.button
              onClick={() => handleStatusChange('served')}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-5 py-3 rounded-xl text-white font-medium bg-gradient-to-r from-purple-500 to-purple-700 shadow-lg"
            >
              Servis Edildi
            </motion.button>
          )}
          
          {isServedTable && (
            <div className="flex space-x-3">
              <motion.button
                onClick={() => handleTableTransfer()}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-5 py-3 rounded-xl text-white font-medium bg-gradient-to-r from-slate-600 to-slate-800 shadow-lg"
              >
                Masa Değiştir
              </motion.button>
              
              <motion.button
                onClick={handleSubmitOrder}
                disabled={orderItems.length === 0 || isSubmitting}
                whileHover={orderItems.length > 0 && !isSubmitting ? { scale: 1.03 } : {}}
                whileTap={orderItems.length > 0 && !isSubmitting ? { scale: 0.97 } : {}}
                className={`px-5 py-3 rounded-xl text-white font-medium flex items-center shadow-lg ${
                  orderItems.length === 0 || isSubmitting
                    ? 'bg-slate-700 cursor-not-allowed opacity-70'
                    : 'bg-gradient-to-r from-blue-500 to-blue-700'
                }`}
              >
                Yeni Sipariş
              </motion.button>
            </div>
          )}
          
          {isOccupiedTable && (
            <div className="flex space-x-3">
              <motion.button
                onClick={handleSubmitOrder}
                disabled={orderItems.length === 0 || isSubmitting}
                whileHover={orderItems.length > 0 && !isSubmitting ? { scale: 1.03 } : {}}
                whileTap={orderItems.length > 0 && !isSubmitting ? { scale: 0.97 } : {}}
                className={`px-5 py-3 rounded-xl text-white font-medium flex items-center shadow-lg ${
                  orderItems.length === 0 || isSubmitting
                    ? 'bg-slate-700 cursor-not-allowed opacity-70'
                    : 'bg-gradient-to-r from-blue-500 to-blue-700'
                }`}
              >
                {isSubmitting ? 'Gönderiliyor...' : 'Sipariş Güncelle'}
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
