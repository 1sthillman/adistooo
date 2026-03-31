import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  X, 
  Coffee,
  Tag,
  Check,
  AlertCircle
} from 'lucide-react'

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

// Masa tipi
interface Table {
  id: string
  table_number: number
  name: string
  status: 'empty' | 'occupied' | 'ready' | 'served'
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

export function TablesSection() {
  const [tables, setTables] = useState<Table[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [editingTable, setEditingTable] = useState<Table | null>(null)
  
  // Form durumu
  const [formData, setFormData] = useState({
    table_number: '',
    name: '',
    category_id: '',
    status: 'empty' as 'empty' | 'occupied' | 'ready' | 'served'
  })
  
  // Kategori form durumu
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    type: 'table' as 'product' | 'table'
  })
  
  const { restaurant } = useAuthStore()
  
  // Masaları ve kategorileri yükle
  useEffect(() => {
    async function loadData() {
      try {
        setIsLoading(true)
        setError(null)
        
        if (!restaurant?.id) {
          throw new Error('Restoran bilgisi bulunamadı')
        }
        
        // Kategorileri yükle
        const { data: categoryData, error: categoryError } = await supabase
          .from('categories')
          .select('*')
          .eq('restaurant_id', restaurant.id)
          .eq('type', 'table')
        
        if (categoryError) throw categoryError
        
        setCategories(categoryData || [])
        
        // Masaları yükle
        const { data: tableData, error: tableError } = await supabase
          .from('tables')
          .select('*, categories(*)')
          .eq('restaurant_id', restaurant.id)
        
        if (tableError) throw tableError
        
        setTables(tableData || [])
      } catch (err: any) {
        console.error('Veri yüklenirken hata:', err)
        setError('Veriler yüklenemedi: ' + err.message)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadData()
  }, [restaurant?.id])
  
  // Masa ekle/güncelle
  const handleSaveTable = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      setError(null)
      
      if (!restaurant?.id) {
        throw new Error('Restoran bilgisi bulunamadı')
      }
      
      // Masa limiti kontrolü - sadece yeni masa eklerken
      if (!editingTable) {
        // Mevcut masa sayısını kontrol et
        if (tables.length >= (restaurant.max_tables || 10) && restaurant.subscription_status !== 'active') {
          throw new Error(`Ücretsiz sürümde en fazla ${restaurant.max_tables || 10} masa ekleyebilirsiniz. Daha fazla masa eklemek için üyelik planınızı yükseltiniz.`)
        }
      }
      
      const tableData = {
        table_number: parseInt(formData.table_number),
        name: formData.name || `Masa ${formData.table_number}`,
        category_id: formData.category_id || null,
        status: formData.status,
        restaurant_id: restaurant.id,
        current_order_id: formData.status === 'empty' ? undefined : null
      }
      
      let result;
      
      if (editingTable) {
        // Masayı güncelle
        result = await supabase
          .from('tables')
          .update(tableData)
          .eq('id', editingTable.id)
          .select('*, categories(*)')
      } else {
        // Yeni masa ekle
        result = await supabase
          .from('tables')
          .insert(tableData)
          .select('*, categories(*)')
      }
      
      if (result.error) throw result.error
      
      // Masaları yeniden yükle
      const { data: updatedTables, error: loadError } = await supabase
        .from('tables')
        .select('*, categories(*)')
        .eq('restaurant_id', restaurant.id)
      
      if (loadError) throw loadError
      
      setTables(updatedTables || [])
      setShowModal(false)
      resetForm()
      
    } catch (err: any) {
      console.error('Masa kaydedilirken hata:', err)
      setError('Masa kaydedilemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Kategori ekle
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      setError(null)
      
      if (!restaurant?.id) {
        throw new Error('Restoran bilgisi bulunamadı')
      }
      
      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: categoryFormData.name,
          type: categoryFormData.type,
          restaurant_id: restaurant.id
        })
        .select()
      
      if (error) throw error
      
      // Kategorileri yeniden yükle
      const { data: updatedCategories, error: loadError } = await supabase
        .from('categories')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .eq('type', 'table')
      
      if (loadError) throw loadError
      
      setCategories(updatedCategories || [])
      setShowCategoryModal(false)
      setCategoryFormData({
        name: '',
        type: 'table'
      })
      
    } catch (err: any) {
      console.error('Kategori eklenirken hata:', err)
      setError('Kategori eklenemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Masa sil
  const handleDeleteTable = async (tableId: string) => {
    if (!confirm('Bu masayı silmek istediğinize emin misiniz?')) return
    
    try {
      setIsLoading(true)
      setError(null)
      
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', tableId)
      
      if (error) throw error
      
      // Masaları güncelle
      setTables(tables.filter(table => table.id !== tableId))
      
    } catch (err: any) {
      console.error('Masa silinirken hata:', err)
      setError('Masa silinemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Masa düzenle
  const handleEditTable = (table: Table) => {
    setEditingTable(table)
    setFormData({
      table_number: table.table_number.toString(),
      name: table.name,
      category_id: table.category_id || '',
      status: table.status
    })
    setShowModal(true)
  }
  
  // Formu sıfırla
  const resetForm = () => {
    setEditingTable(null)
    setFormData({
      table_number: '',
      name: '',
      category_id: '',
      status: 'empty'
    })
  }
  
  // Filtrelenmiş masalar
  const filteredTables = tables.filter(table => {
    const matchesSearch = table.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         table.table_number.toString().includes(searchTerm)
    
    const matchesCategory = selectedCategory ? table.category_id === selectedCategory : true
    
    return matchesSearch && matchesCategory
  })
  
  // Masa durumuna göre renk
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'empty': return 'bg-gradient-to-br from-blue-500/80 to-blue-700/80'
      case 'occupied': return 'bg-gradient-to-br from-purple-500/80 to-purple-700/80'
      case 'ready': return 'bg-gradient-to-br from-green-500/80 to-green-700/80'
      case 'served': return 'bg-gradient-to-br from-orange-500/80 to-orange-700/80'
      default: return 'bg-gradient-to-br from-slate-500/80 to-slate-700/80'
    }
  }
  
  // Masa durumu adı
  const getStatusName = (status: string) => {
    switch (status) {
      case 'empty': return 'Boş'
      case 'occupied': return 'Dolu'
      case 'ready': return 'Hazır'
      case 'served': return 'Servis Edildi'
      default: return status
    }
  }

  return (
    <motion.div {...fadeIn} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold">Masa Yönetimi</h1>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowCategoryModal(true)}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-slate-800/80 border border-white/10 rounded-xl text-white font-medium"
          >
            <Tag size={18} />
            <span>Kategori Ekle</span>
          </button>
          
          <button
            onClick={() => {
              resetForm()
              setShowModal(true)
            }}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl text-white font-medium"
          >
            <Plus size={18} />
            <span>Masa Ekle</span>
          </button>
        </div>
      </div>
      
      {error && (
        <div className="p-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-200">
          {error}
        </div>
      )}
      
      {/* Filtreleme - Mobil Uyumlu */}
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
        
        {/* Kategori filtreleme - Mobil uyumlu */}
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
      
      {/* Kategori Listesi - Yatay Kaydırma (Mobil Uyumlu) */}
      {categories.length > 0 && (
        <div className="overflow-x-auto pb-2 no-scrollbar">
          <div className="flex space-x-2 px-1 py-1">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-2 rounded-full text-sm font-medium whitespace-nowrap flex-shrink-0 ${
                !selectedCategory
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                  : 'bg-slate-800/50 border border-white/10 text-slate-300 hover:bg-slate-700/50'
              }`}
            >
              Tümü
            </button>
            
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-3 py-2 rounded-full text-sm font-medium whitespace-nowrap flex-shrink-0 ${
                  selectedCategory === category.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                    : 'bg-slate-800/50 border border-white/10 text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                <span className="truncate max-w-[120px] block">{category.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Masa Listesi - Mobil Uyumlu Grid */}
      {isLoading ? (
        <div className="p-8 text-center text-slate-400">Yükleniyor...</div>
      ) : filteredTables.length === 0 ? (
        <div className="p-8 text-center text-slate-400">
          {searchTerm || selectedCategory ? 'Arama kriterlerine uygun masa bulunamadı' : 'Henüz masa eklenmemiş'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 p-1">
          {filteredTables.map((table) => (
            <motion.div
              key={table.id}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`${getStatusColor(table.status)} backdrop-blur-sm border border-white/20 rounded-xl overflow-hidden shadow-lg`}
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
              
              <div className="bg-black/20 p-2 flex justify-between">
                <button
                  onClick={() => handleEditTable(table)}
                  className="flex-1 py-1 text-center text-xs text-white/90 hover:bg-white/10 rounded"
                >
                  Düzenle
                </button>
                <button
                  onClick={() => handleDeleteTable(table.id)}
                  className="flex-1 py-1 text-center text-xs text-white/90 hover:bg-white/10 rounded"
                >
                  Sil
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      
      {/* Masa Ekleme/Düzenleme Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-slate-800 rounded-2xl border border-white/10 shadow-xl overflow-hidden"
          >
            <div className="flex justify-between items-center p-4 border-b border-white/10">
              <h2 className="text-lg font-semibold">
                {editingTable ? 'Masa Düzenle' : 'Yeni Masa Ekle'}
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 rounded-md hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveTable} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Masa Numarası
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.table_number}
                  onChange={(e) => setFormData({...formData, table_number: e.target.value})}
                  required
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Masa Adı (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder={`Masa ${formData.table_number || ''}`}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Kategori
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({...formData, category_id: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="">Kategori Seçin</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Durum
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="empty">Boş</option>
                  <option value="occupied">Dolu</option>
                  <option value="ready">Hazır</option>
                  <option value="served">Servis Edildi</option>
                </select>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl text-white font-medium"
                >
                  {isLoading ? 'Kaydediliyor...' : (editingTable ? 'Güncelle' : 'Masa Ekle')}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      
      {/* Kategori Ekleme Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-slate-800 rounded-2xl border border-white/10 shadow-xl overflow-hidden"
          >
            <div className="flex justify-between items-center p-4 border-b border-white/10">
              <h2 className="text-lg font-semibold">Yeni Masa Kategorisi Ekle</h2>
              <button 
                onClick={() => setShowCategoryModal(false)}
                className="p-1 rounded-md hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveCategory} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Kategori Adı
                </label>
                <input
                  type="text"
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({...categoryFormData, name: e.target.value})}
                  required
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div className="flex justify-end space-x-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl text-white font-medium"
                >
                  {isLoading ? 'Ekleniyor...' : 'Kategori Ekle'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}