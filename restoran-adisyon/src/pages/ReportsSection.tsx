import React, { useState, useEffect, Suspense } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import { supabase } from '../lib/supabase'
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Award,
  Users,
  Coffee,
  ArrowRight,
  Clock,
  Download,
  Filter,
  Search,
  RefreshCw
} from 'lucide-react'
// Dinamik import ile ApexCharts yükle
const Chart = React.lazy(() => import('react-apexcharts'));

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

export function ReportsSection() {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [isLoading, setIsLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const { restaurant } = useAuthStore()
  
  // Gerçek veriler için state'ler
  const [salesData, setSalesData] = useState({
    daily: { total: 0, count: 0, topProduct: '', topWaiter: '' },
    weekly: { total: 0, count: 0, topProduct: '', topWaiter: '' },
    monthly: { total: 0, count: 0, topProduct: '', topWaiter: '' }
  })
  
  // Grafik verilerini tutacak state'ler
  const [salesChartData, setSalesChartData] = useState<{
    options: any;
    series: Array<{name: string; data: number[]}>;
  }>({
    options: {
      chart: {
        id: 'sales-chart',
        toolbar: {
          show: false
        },
        background: 'transparent'
      },
      xaxis: {
        categories: ['Yükleniyor...'],
        labels: {
          style: {
            colors: '#94a3b8'
          }
        }
      },
      yaxis: {
        labels: {
          style: {
            colors: '#94a3b8'
          },
          formatter: (value: number) => `₺${value}`
        }
      },
      colors: ['#3b82f6', '#8b5cf6'],
      stroke: {
        curve: 'smooth',
        width: 3
      },
      grid: {
        borderColor: 'rgba(255, 255, 255, 0.1)',
        row: {
          colors: ['transparent', 'transparent']
        }
      },
      legend: {
        labels: {
          colors: '#fff'
        }
      },
      tooltip: {
        theme: 'dark'
      },
      dataLabels: {
        enabled: false
      }
    },
    series: [
      {
        name: 'Satışlar',
        data: [0]
      },
      {
        name: 'Siparişler',
        data: [0]
      }
    ]
  })
  
  // Pasta grafik verisi
  const [productChartData, setProductChartData] = useState<{
    options: any;
    series: number[];
  }>({
    options: {
      chart: {
        type: 'donut',
        background: 'transparent'
      },
      colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'],
      labels: ['Yükleniyor...'],
      legend: {
        position: 'bottom',
        labels: {
          colors: '#fff'
        }
      },
      tooltip: {
        theme: 'dark'
      },
      dataLabels: {
        enabled: false
      }
    },
    series: [100]
  })
  
  // Verileri yükle
  useEffect(() => {
    console.log('useEffect tetiklendi, veri yükleniyor...');
    console.log('Restaurant ID:', restaurant?.id);
    console.log('Active Tab:', activeTab);
    if (restaurant?.id) {
      // Sayfa yüklendiğinde verileri getir
      loadReportData();
    } else {
      console.error('Restaurant ID bulunamadı! Gerçek veriler gösterilemiyor.');
      
      // Restaurant ID yoksa, yükleme durumunu kapat
      setIsLoading(false);
    }
  }, [activeTab, restaurant?.id]);
  
  // Verileri yükleyen fonksiyon
  const loadReportData = async () => {
    console.log('Rapor verileri yükleniyor...');
    if (!restaurant?.id) {
      console.error('Restaurant ID bulunamadı, veriler yüklenemedi');
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      // Gerçek veriler için Supabase sorguları
      const restaurantId = restaurant.id;
      
      // Periyoda göre tarih aralığını belirle
      const today = new Date();
      let startDate = new Date();
      
      if (activeTab === 'daily') {
        startDate.setHours(0, 0, 0, 0); // Bugünün başlangıcı
      } else if (activeTab === 'weekly') {
        startDate.setDate(today.getDate() - 7); // Son 7 gün
      } else if (activeTab === 'monthly') {
        startDate.setMonth(today.getMonth() - 1); // Son 30 gün
      }
      
      // Supabase'in tarih formatı sorunlarını önlemek için tarih formatını düzelt
      const startDateStr = startDate.toISOString().split('.')[0];
      const endDateStr = today.toISOString().split('.')[0];
      
      console.log(`Raporlar - Tarih aralığı: ${startDateStr} - ${endDateStr}`);
      
      // 1. Toplam satış ve sipariş sayısı
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('id, total_amount, created_at, status')
        .in('status', ['paid', 'completed'])
        .eq('restaurant_id', restaurantId)
        .gte('created_at', startDateStr)
        .lte('created_at', endDateStr);
      
      if (ordersError) {
        console.error('Sipariş verileri alınırken hata:', ordersError);
      } else {
        console.log(`Raporlar - ${activeTab} için ${ordersData?.length || 0} sipariş bulundu`);
        
        // Toplam tutarı hesapla
        const total = ordersData?.reduce((sum, order) => {
          return sum + (parseFloat(order.total_amount) || 0);
        }, 0) || 0;
        
        // 2. En çok satan ürünleri bul - Direkt sorgu kullan
        let topProduct = '';
        let topProductsList: Array<{name: string; count: number; amount: number}> = [];
        let productChartSeries: number[] = [];
        let productLabels: string[] = [];
        
        console.log('Filtrelenmiş ödenen siparişler:', ordersData?.length || 0);
        console.log('Toplam ciro:', total);
        
        // Ürünleri sipariş öğelerinden çek
        const { data: orderItemsData } = await supabase
          .from('order_items')
          .select('product_id, product_name, quantity, price')
          .eq('restaurant_id', restaurantId)
          .in('order_id', ordersData?.map(o => o.id) || []);
          
        // Ürün verilerini grupla ve say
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
          
          // En çok satanlara göre sırala
          topProductsList = Object.keys(productCounts)
            .filter(name => name !== 'Porsiyon Köfte' && name !== 'Test Garson') // Gerçek olmayan ürünleri filtrele
            .map(name => ({
              name,
              count: productCounts[name],
              amount: productAmounts[name]
            })).sort((a, b) => b.count - a.count);
          
          topProduct = topProductsList.length > 0 ? topProductsList[0].name : 'Veri yok';
          
          // En fazla 5 ürün al
          const limitedProducts = topProductsList.slice(0, 5);
          
          // Grafik verilerini hazırla
          productChartSeries = limitedProducts.map(p => p.count);
          productLabels = limitedProducts.map(p => p.name);
        } else {
          topProduct = 'Veri yok';
        }

        

        
        // 3. En iyi garsonları bul - Direkt sorgu kullan
        console.log('Sipariş öğeleri:', orderItemsData?.length || 0);
        
        // Garsonları siparişlerden çek
        const { data: waitersOrdersData } = await supabase
          .from('orders')
          .select('waiter_id, total_amount')
          .eq('restaurant_id', restaurantId)
          .in('status', ['paid', 'completed'])
          .gte('created_at', startDateStr)
          .lte('created_at', endDateStr)
          .limit(100);
          
        // Garson ID'lerini çek
        const waiterIds = waitersOrdersData?.map(o => o.waiter_id).filter(id => id) || [];
        
        console.log('Garson siparişleri:', waitersOrdersData?.length || 0);
        
        // Garson bilgilerini çek - staff tablosunda değil users tablosunda
        const { data: userData } = await supabase
          .from('users')
          .select('id, full_name')
          .in('id', waiterIds);
          
        console.log('Garson bilgileri:', userData?.length || 0);
        
        // Garson isimlerini ID'ye göre eşle
        const waiterNames: Record<string, string> = {};
        if (userData?.length) {
          userData.forEach(user => {
            waiterNames[user.id] = user.full_name;
          });
        }
        
        // Garsonları grupla ve say
        const waiterOrders: Record<string, number> = {};
        const waiterAmounts: Record<string, number> = {};
        
        if (waitersOrdersData?.length) {
          waitersOrdersData.forEach(order => {
            if (order.waiter_id && waiterNames[order.waiter_id]) {
              const name = waiterNames[order.waiter_id];
              // Test Garson ismini filtrele
              if (name !== 'Test Garson') {
                if (!waiterOrders[name]) {
                  waiterOrders[name] = 0;
                  waiterAmounts[name] = 0;
                }
                waiterOrders[name]++;
                waiterAmounts[name] += parseFloat(order.total_amount) || 0;
              }
            }
          });
          
          // Önceki koddan kaldırıldı, yukarıya taşındı
        }
          
        
        // 4. Son siparişleri al - sadece bu restorana ait olanlar
        let recentOrdersData: any[] = [];
        try {
          const { data, error } = await supabase
            .from('orders')
            .select('id, table_id, total_amount, status, created_at')
            .eq('restaurant_id', restaurantId)
            .in('status', ['paid', 'completed'])
            .order('created_at', { ascending: false })
            .limit(10);
          
          if (error) {
            console.error('Son siparişler alınırken hata:', error);
          } else {
            recentOrdersData = data || [];
            
            // Masa bilgilerini çek
            const tableIds = recentOrdersData?.map(o => o.table_id).filter(id => id) || [];
            
            if (tableIds.length > 0) {
              const { data: tablesData } = await supabase
                .from('tables')
                .select('id, name')
                .in('id', tableIds);
                
              // Masa isimlerini ID'ye göre eşle
              const tableNames: Record<string, string> = {};
              if (tablesData?.length) {
                tablesData.forEach(table => {
                  tableNames[table.id] = table.name || `Masa #${table.id.substring(0, 4)}`;
                });
              }
              
              // Siparişlere masa isimlerini ekle
              recentOrdersData = recentOrdersData.map(order => ({
                ...order,
                tableName: tableNames[order.table_id] || `Sipariş #${order.id.substring(0, 4)}`
              }));
              
              // Garson bilgilerini çek
              const waiterIds = recentOrdersData?.map(o => o.waiter_id).filter(id => id) || [];
              
              if (waiterIds.length > 0) {
                const { data: waitersData } = await supabase
                  .from('users')
                  .select('id, full_name')
                  .in('id', waiterIds);
                  
                // Garson isimlerini ID'ye göre eşle
                const waiterNames: Record<string, string> = {};
                if (waitersData?.length) {
                  waitersData.forEach(waiter => {
                    waiterNames[waiter.id] = waiter.full_name || `Garson #${waiter.id.substring(0, 4)}`;
                  });
                }
                
                // Siparişlere garson isimlerini ekle
                recentOrdersData = recentOrdersData.map(order => ({
                  ...order,
                  waiterName: waiterNames[order.waiter_id] || 'Bilinmiyor'
                }));
              }
            }
          }
        } catch (error) {
          console.error('Son siparişler sorgusu başarısız:', error);
        }
          
        let recentOrdersList: Array<{
          id: string;
          table: string;
          total: number;
          time: string;
          status: string;
          waiter?: string;
          items?: number;
        }> = [];
        
        if (recentOrdersData?.length) {
          // Son siparişleri formatla
          recentOrdersList = recentOrdersData.map(order => {
            const orderTime = new Date(order.created_at);
            const now = new Date();
            const diffMinutes = Math.floor((now.getTime() - orderTime.getTime()) / (1000 * 60));
            
            let timeText = '';
            if (diffMinutes < 60) {
              timeText = `${diffMinutes} dk önce`;
            } else if (diffMinutes < 24 * 60) {
              timeText = `${Math.floor(diffMinutes / 60)} saat önce`;
            } else {
              timeText = `${Math.floor(diffMinutes / (60 * 24))} gün önce`;
            }
            
            // Sipariş öğeleri sayısını varsayılan olarak 1 yap
            let itemsCount = 1;
            
            return {
              id: order.id,
              table: order.tableName || `Sipariş #${order.id.substring(0, 4)}`,
              total: parseFloat(order.total_amount) || 0,
              time: timeText,
              status: order.status,
              waiter: order.waiterName || 'Bilinmiyor',
              items: itemsCount
            };
          });
        }
        
        // 5. Satış grafiği için verileri hazırla
        let salesChartCategories: string[] = [];
        let salesChartValues: number[] = [];
        let orderCountValues: number[] = [];
        
        console.log('Sipariş verileri:', ordersData);
        
        if (activeTab === 'daily') {
          // Saatlik veri
          const hourlyData = Array(24).fill(0);
          const hourlyOrders = Array(24).fill(0);
          
          ordersData?.forEach(order => {
            const hour = new Date(order.created_at).getHours();
            hourlyData[hour] += parseFloat(order.total_amount) || 0;
            hourlyOrders[hour]++;
          });
          
          salesChartCategories = Array(24).fill(0).map((_, i) => `${i}:00`);
          salesChartValues = hourlyData;
          orderCountValues = hourlyOrders;
        } else if (activeTab === 'weekly') {
          // Günlük veri (son 7 gün)
          const dailyData = Array(7).fill(0);
          const dailyOrders = Array(7).fill(0);
          const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
          
          ordersData?.forEach(order => {
            const orderDate = new Date(order.created_at);
            const dayIndex = (today.getDate() - orderDate.getDate() + 7) % 7;
            if (dayIndex < 7) {
              dailyData[6 - dayIndex] += parseFloat(order.total_amount) || 0;
              dailyOrders[6 - dayIndex]++;
            }
          });
          
          const lastWeekDays = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            lastWeekDays.push(dayNames[d.getDay()]);
          }
          
          salesChartCategories = lastWeekDays;
          salesChartValues = dailyData;
          orderCountValues = dailyOrders;
        } else if (activeTab === 'monthly') {
          // Haftalık veri (son 4 hafta)
          const weeklyData = Array(4).fill(0);
          const weeklyOrders = Array(4).fill(0);
          
          ordersData?.forEach(order => {
            const orderDate = new Date(order.created_at);
            const weekDiff = Math.floor((today.getTime() - orderDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
            if (weekDiff < 4) {
              weeklyData[3 - weekDiff] += parseFloat(order.total_amount) || 0;
              weeklyOrders[3 - weekDiff]++;
            }
          });
          
          salesChartCategories = ['4 Hafta Önce', '3 Hafta Önce', '2 Hafta Önce', 'Bu Hafta'];
          salesChartValues = weeklyData;
          orderCountValues = weeklyOrders;
        }
        
        // En iyi garson
        const waiterList = Object.keys(waiterOrders).map(name => ({
          name,
          orders: waiterOrders[name],
          amount: waiterAmounts[name]
        })).sort((a, b) => b.amount - a.amount);
        
        // Önce waiterList'i güncelle, sonra bestWaiter'i al
        setTopWaiters(waiterList.length > 0 ? waiterList : [{ name: 'Veri yok', orders: 0, amount: 0 }]);
        
        const bestWaiter = waiterList.length > 0 ? waiterList[0].name : 'Veri yok';
        
        // Tüm verileri güncelle
        try {
          console.log('Veri güncellemesi yapılıyor...');
          console.log('Toplam:', total);
          console.log('Sipariş Sayısı:', ordersData?.length || 0);
          console.log('En Çok Satan Ürün:', topProduct);
          console.log('En İyi Garson:', bestWaiter);
          
          // Doğrudan güncelleme yapalım
          setSalesData(prevData => ({
            ...prevData,
            [activeTab]: { 
              total: Math.round(total * 100) / 100, 
              count: ordersData?.length || 0, 
              topProduct: topProduct || 'Veri yok', 
              topWaiter: bestWaiter || 'Veri yok' 
            }
          }));
          
          console.log('Veri güncellemesi tamamlandı:', activeTab);
        } catch (error) {
          console.error('Veri güncellenirken hata:', error);
        }
        
        // Grafik verilerini güncelle
        try {
          setSalesChartData(prev => ({
            ...prev,
            options: {
              ...prev.options,
              xaxis: {
                ...prev.options.xaxis,
                categories: salesChartCategories || []
              }
            },
            series: [
              {
                name: 'Satışlar',
                data: salesChartValues || []
              },
              {
                name: 'Siparişler',
                data: orderCountValues || []
              }
            ]
          }));
        } catch (error) {
          console.error('Grafik verileri güncellenirken hata:', error);
        }
        
        // Ürün dağılım grafiğini güncelle
        try {
          setProductChartData(prev => ({
            ...prev,
            options: {
              ...prev.options,
              labels: productLabels && productLabels.length > 0 ? productLabels : ['Veri yok']
            },
            series: productChartSeries && productChartSeries.length > 0 ? productChartSeries : [100]
          }));
          
          // Gerçek verileri kullan
          setTopProducts(topProductsList && topProductsList.length > 0 ? topProductsList : [{ name: 'Veri yok', count: 0, amount: 0 }]);
          // Garson listesi zaten güncellenmiş olmalı
          setRecentOrders(recentOrdersList && recentOrdersList.length > 0 ? recentOrdersList : [{ id: '0', table: 'Veri yok', total: 0, time: '-', status: 'pending', waiter: 'Bilinmiyor' }]);
        } catch (error) {
          console.error('Veri güncellenirken hata:', error);
        }
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Rapor verileri yüklenirken hata:', error);
      setIsLoading(false);
    }
  };
  
  const currentData = salesData[activeTab] || { total: 0, count: 0, topProduct: 'Veri yok', topWaiter: 'Veri yok' }
  
  // Ürün, garson ve sipariş verileri için state'ler
  const [topProducts, setTopProducts] = useState<Array<{
    name: string;
    count: number;
    amount: number;
  }>>([])
  
  const [topWaiters, setTopWaiters] = useState<Array<{
    name: string;
    orders: number;
    amount: number;
  }>>([])
  
  const [recentOrders, setRecentOrders] = useState<Array<{
    id: string;
    table: string;
    items?: number;
    total: number;
    time: string;
    status: string;
    waiter?: string;
  }>>([

  ])
  
  // Sipariş durumu sınıfı
  const getOrderStatusClass = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-purple-500/20 text-purple-400'
      case 'preparing': return 'bg-blue-500/20 text-blue-400'
      case 'ready': return 'bg-green-500/20 text-green-400'
      case 'served': return 'bg-orange-500/20 text-orange-400'
      case 'paid': return 'bg-teal-500/20 text-teal-400'
      default: return 'bg-slate-500/20 text-slate-400'
    }
  }

  // Verileri yenile
  const refreshData = () => {
    console.log('Veriler manuel olarak yenileniyor...');
    loadReportData();
  };
  
  // Raporu dışa aktar
  const exportReport = () => {
    const dataStr = JSON.stringify({
      period: activeTab,
      data: currentData,
      topProducts,
      topWaiters,
      recentOrders,
      date: new Date().toISOString()
    });
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `rapor-${activeTab}-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <motion.div {...fadeIn} className="space-y-4 pb-20 md:pb-6 max-w-full overflow-x-hidden">
      {/* Başlık ve Kontroller */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3 pb-2">
        <h1 className="text-xl sm:text-2xl font-semibold">Raporlar ve İstatistikler</h1>
        
        <div className="flex flex-wrap gap-2">
          {/* Arama Kutusu */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50 w-full"
            />
          </div>
          
          {/* Butonlar */}
          <div className="flex gap-2 flex-wrap">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 bg-slate-800/50 border border-white/10 rounded-xl text-white hover:bg-slate-700/50 flex items-center"
              title="Filtrele"
            >
              <Filter size={16} />
              <span className="ml-1 hidden sm:inline">Filtre</span>
            </button>
            
            <button 
              onClick={refreshData}
              className="p-2 bg-slate-800/50 border border-white/10 rounded-xl text-white hover:bg-slate-700/50 flex items-center"
              title="Yenile"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              <span className="ml-1 hidden sm:inline">Yenile</span>
            </button>
            
            <button 
              onClick={exportReport}
              className="p-2 bg-slate-800/50 border border-white/10 rounded-xl text-white hover:bg-slate-700/50 flex items-center"
              title="Dışa Aktar"
            >
              <Download size={16} />
              <span className="ml-1 hidden sm:inline">Dışa Aktar</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Filtreler (Göster/Gizle) */}
      {showFilters && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Zaman aralığı seçimi */}
            <div>
              <label className="block text-sm text-slate-400 mb-1">Zaman Aralığı</label>
              <div className="bg-slate-700/50 backdrop-blur-sm rounded-xl p-1 flex">
          <button
            onClick={() => setActiveTab('daily')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'daily'
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Bugün
          </button>
          <button
            onClick={() => setActiveTab('weekly')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'weekly'
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Haftalık
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'monthly'
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Aylık
          </button>
        </div>
      </div>
            
            {/* Diğer filtreler */}
            <div>
              <label className="block text-sm text-slate-400 mb-1">Kategori</label>
              <select className="w-full p-2 bg-slate-700/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50">
                <option value="">Tüm Kategoriler</option>
                <option value="food">Yemekler</option>
                <option value="drink">İçecekler</option>
                <option value="dessert">Tatlılar</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm text-slate-400 mb-1">Personel</label>
              <select className="w-full p-2 bg-slate-700/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50">
                <option value="">Tüm Personel</option>
                {topWaiters.map((waiter, index) => (
                  <option key={index} value={index.toString()}>{waiter.name}</option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>
      )}
      
      {/* Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 px-3">
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-400">Toplam Ciro</p>
              <p className="text-2xl font-semibold mt-1">₺{currentData?.total ? currentData.total.toLocaleString() : '0'}</p>
              <p className="text-xs text-slate-500 mt-1">{currentData?.count || 0} sipariş</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center">
              <DollarSign size={20} className="text-white" />
            </div>
          </div>
        </motion.div>
        
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-400">En Çok Satan Ürün</p>
              <p className="text-2xl font-semibold mt-1">{currentData?.topProduct || 'Veri yok'}</p>
              <p className="text-xs text-slate-500 mt-1">Toplam satış: {topProducts && topProducts.length > 0 ? topProducts[0].count : 0} adet</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 flex items-center justify-center">
              <Coffee size={20} className="text-white" />
            </div>
          </div>
        </motion.div>
        
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-400">En İyi Garson</p>
              <p className="text-2xl font-semibold mt-1">{currentData?.topWaiter || 'Veri yok'}</p>
              <p className="text-xs text-slate-500 mt-1">Toplam satış: ₺{topWaiters && topWaiters.length > 0 ? topWaiters[0].amount.toLocaleString() : '0'}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <Users size={20} className="text-white" />
            </div>
          </div>
        </motion.div>
        
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-400">Ortalama Sipariş</p>
              <p className="text-2xl font-semibold mt-1">₺{currentData?.count && currentData?.count > 0 ? Math.round(currentData.total / currentData.count).toLocaleString() : '0'}</p>
              <p className="text-xs text-slate-500 mt-1">Kişi başı ortalama</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
              <TrendingUp size={20} className="text-white" />
            </div>
          </div>
        </motion.div>
      </div>
      
      {/* Grafik Kartları */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4 px-3">
        {/* Satış Grafiği */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-white/10 flex justify-between items-center">
            <h2 className="font-semibold text-lg flex items-center">
              <BarChart3 className="mr-2 text-blue-400" size={18} />
              Satış Grafiği
            </h2>
            <div className="flex gap-2">
              <button className="text-xs bg-slate-700/50 hover:bg-slate-600/50 px-3 py-1 rounded-lg">Günlük</button>
              <button className="text-xs bg-slate-700/50 hover:bg-slate-600/50 px-3 py-1 rounded-lg">Haftalık</button>
            </div>
          </div>
          
          <div className="p-4 overflow-x-auto">
            <Suspense fallback={<div className="flex items-center justify-center h-[300px]">Grafik yükleniyor...</div>}>
              <div className="w-full min-w-[250px] max-w-[800px] mx-auto">
                {salesChartData.series[0].data.length > 0 && 
                 salesChartData.series[0].data.some(value => value !== 0) && 
                 salesChartData.options.xaxis.categories[0] !== 'Yükleniyor...' ? (
                  <Chart
                    options={salesChartData.options}
                    series={salesChartData.series}
                    type="line"
                    height={300}
                    width="100%"
                  />
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-slate-400">
                    <div className="text-center">
                      <TrendingUp size={40} className="mx-auto mb-3 opacity-30" />
                      <p>Bu dönem için veri bulunmuyor</p>
                    </div>
                  </div>
                )}
              </div>
            </Suspense>
          </div>
        </div>
        
        {/* Ürün Dağılımı */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-white/10 flex justify-between items-center">
            <h2 className="font-semibold text-lg flex items-center">
              <Coffee className="mr-2 text-purple-400" size={18} />
              Ürün Dağılımı
            </h2>
          </div>
          
          <div className="p-4 overflow-x-auto">
            <Suspense fallback={<div className="flex items-center justify-center h-[300px]">Grafik yükleniyor...</div>}>
              <div className="w-full min-w-[250px] max-w-[500px] mx-auto">
                {productChartData.series.length > 0 && 
                 productChartData.series[0] !== 100 && 
                 productChartData.options.labels && 
                 productChartData.options.labels[0] !== 'Yükleniyor...' &&
                 productChartData.options.labels[0] !== 'Veri yok' ? (
                  <Chart
                    options={productChartData.options}
                    series={productChartData.series}
                    type="donut"
                    height={300}
                    width="100%"
                  />
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-slate-400">
                    <div className="text-center">
                      <Coffee size={40} className="mx-auto mb-3 opacity-30" />
                      <p>Bu dönem için ürün verisi bulunmuyor</p>
                    </div>
                  </div>
                )}
              </div>
            </Suspense>
          </div>
        </div>
      </div>
      
      {/* İstatistikler - 2 Sütun Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 px-3">
        {/* En Çok Satan Ürünler */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-white/10 flex justify-between items-center">
            <h2 className="font-semibold text-lg flex items-center">
              <Award className="mr-2 text-amber-400" size={18} />
              En Çok Satan Ürünler
            </h2>
            <button className="text-xs bg-slate-700/50 hover:bg-slate-600/50 px-3 py-1 rounded-lg flex items-center">
              <Download size={12} className="mr-1" />
              CSV
            </button>
          </div>
          
          <div className="divide-y divide-white/5">
            {topProducts.map((product, index) => (
              <div key={index} className="p-4 hover:bg-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-amber-500/30 to-amber-700/30 flex items-center justify-center mr-3 text-amber-400 font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-slate-400">{product.count} adet</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₺{product.amount?.toLocaleString() || '0'}</p>
                    <p className="text-xs text-slate-400">Toplam Satış</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* En İyi Garsonlar */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-white/10 flex justify-between items-center">
            <h2 className="font-semibold text-lg flex items-center">
              <Users className="mr-2 text-blue-400" size={18} />
              En İyi Garsonlar
            </h2>
            <button className="text-xs bg-slate-700/50 hover:bg-slate-600/50 px-3 py-1 rounded-lg flex items-center">
              <Download size={12} className="mr-1" />
              CSV
            </button>
          </div>
          
          <div className="divide-y divide-white/5">
            {topWaiters.map((waiter, index) => (
              <div key={index} className="p-4 hover:bg-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500/30 to-blue-700/30 flex items-center justify-center mr-3 text-blue-400 font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{waiter.name}</p>
                      <p className="text-xs text-slate-400">{waiter.orders} sipariş</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₺{waiter.amount?.toLocaleString() || '0'}</p>
                    <p className="text-xs text-slate-400">Toplam Satış</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Son Siparişler */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden mx-3 mb-4">
        <div className="p-4 border-b border-white/10 flex justify-between items-center">
          <h2 className="font-semibold text-lg flex items-center">
            <Clock className="mr-2 text-purple-400" size={18} />
            Son Siparişler
          </h2>
          <div className="flex items-center gap-2">
            <select className="text-xs bg-slate-700/50 border border-white/10 rounded-lg px-2 py-1">
              <option value="all">Tüm Durumlar</option>
              <option value="served">Servis Edildi</option>
              <option value="paid">Ödendi</option>
            </select>
          <button className="text-sm text-slate-400 hover:text-white flex items-center">
            Tümünü Gör
            <ArrowRight size={16} className="ml-1" />
          </button>
          </div>
        </div>
        
        <div className="divide-y divide-white/5 overflow-x-auto">
          <div className="hidden lg:block min-w-[600px] lg:min-w-full">
            {/* Tablo Başlık */}
            <div className="bg-slate-700/30 p-3 grid grid-cols-6 text-xs font-medium text-slate-300">
              <div>Masa</div>
              <div>Ürünler</div>
              <div>Garson</div>
              <div>Zaman</div>
              <div>Tutar</div>
              <div>Durum</div>
            </div>
            
            {/* Tablo İçerik */}
            {isLoading ? (
              <div className="p-8 text-center text-slate-400">Yükleniyor...</div>
            ) : recentOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-400">Henüz sipariş bulunmuyor</div>
            ) : (
              recentOrders.map((order) => (
                <div key={order.id} className="p-3 grid grid-cols-6 items-center hover:bg-white/5 transition-colors">
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center mr-2 text-slate-300">
                      {order.table.charAt(0)}
                    </div>
                    <span>{order.table}</span>
                  </div>
                  <div>{order.items} ürün</div>
                  <div>{order.waiter || 'Bilinmiyor'}</div>
                  <div>{order.time}</div>
                  <div className="font-medium">₺{order.total}</div>
                  <div>
                    <span className={`px-2 py-1 rounded-full text-xs ${getOrderStatusClass(order.status)}`}>
                      {order.status === 'pending' && 'Bekliyor'}
                      {order.status === 'preparing' && 'Hazırlanıyor'}
                      {order.status === 'ready' && 'Hazır'}
                      {order.status === 'served' && 'Servis Edildi'}
                      {order.status === 'paid' && 'Ödendi'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* Mobil Görünüm - Kart Listesi */}
        <div className="block lg:hidden">
        <div className="divide-y divide-white/5">
          {recentOrders.map((order) => (
            <div key={order.id} className="p-4 hover:bg-white/5">
              <div className="flex flex-col justify-between gap-2">
                <div className="flex items-center">
                  <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center mr-2 text-slate-300">
                    {order.table.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{order.table}</p>
                    <p className="text-xs text-slate-400">{order.items} ürün</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-2">
                  <div className="text-center">
                    <p className="text-xs text-slate-400">Toplam</p>
                    <p className="font-semibold">₺{order.total}</p>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-xs text-slate-400">Zaman</p>
                    <p className="text-sm">{order.time}</p>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-xs text-slate-400">Durum</p>
                    <span className={`px-2 py-1 rounded-full text-xs ${getOrderStatusClass(order.status)}`}>
                      {order.status === 'pending' && 'Bekliyor'}
                      {order.status === 'preparing' && 'Hazırlanıyor'}
                      {order.status === 'ready' && 'Hazır'}
                      {order.status === 'served' && 'Servis Edildi'}
                      {order.status === 'paid' && 'Ödendi'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
        
        {/* Sayfalama */}
        <div className="p-4 border-t border-white/10 flex justify-between items-center">
          <div className="text-sm text-slate-400">
            Toplam <span className="font-medium text-white">{recentOrders.length}</span> sipariş
          </div>
          
          <div className="flex gap-2">
            <button className="px-3 py-1 rounded-lg bg-slate-700/50 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              Önceki
            </button>
            <button className="px-3 py-1 rounded-lg bg-blue-500 text-sm">
              1
            </button>
            <button className="px-3 py-1 rounded-lg bg-slate-700/50 text-sm">
              2
            </button>
            <button className="px-3 py-1 rounded-lg bg-slate-700/50 text-sm">
              Sonraki
            </button>
          </div>
        </div>
      </div>
      
      {/* Yükleme Durumu */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-800 p-6 rounded-xl shadow-xl flex flex-col items-center">
            <RefreshCw size={32} className="text-blue-500 animate-spin mb-4" />
            <p className="text-lg font-medium">Veriler yükleniyor...</p>
            <p className="text-sm text-slate-400 mt-2">Lütfen bekleyin</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}




