import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  X, 
  Image as ImageIcon,
  Tag,
  DollarSign,
  FileText,
  Check,
  ChevronRight,
  ArrowLeft
} from 'lucide-react'

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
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

// Kategori tipi
interface Category {
  id: string
  name: string
  restaurant_id: string
  type: 'product' | 'table'
}

export function ProductsSection() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  
  // Form durumu
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    image_url: '',
    is_available: true,
    options: ''
  })
  
  // Kategori form durumu
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    type: 'product' as 'product' | 'table'
  })
  
  const navigate = useNavigate()
  const { restaurant } = useAuthStore()
  
  // Ürünleri ve kategorileri yükle
  useEffect(() => {
    let isMounted = true;
    
    async function loadData() {
      try {
        if (!isMounted) return;
        setIsLoading(true)
        setError(null)
        
        if (!restaurant?.id) {
          throw new Error('Restoran bilgisi bulunamadı')
        }
        
        // Paralel olarak kategorileri ve ürünleri yükle
        const [categoryResponse, productResponse] = await Promise.all([
          // Kategorileri yükle
          supabase
            .from('categories')
            .select('*')
            .eq('restaurant_id', restaurant.id)
            .eq('type', 'product'),
            
          // Ürünleri yükle
          supabase
            .from('products')
            .select('*, categories(*)')
            .eq('restaurant_id', restaurant.id)
        ]);
        
        if (categoryResponse.error) throw categoryResponse.error;
        if (productResponse.error) throw productResponse.error;
        
        if (isMounted) {
          setCategories(categoryResponse.data || []);
          setProducts(productResponse.data || []);
        }
      } catch (err: any) {
        console.error('Veri yüklenirken hata:', err)
        if (isMounted) {
          setError('Veriler yüklenemedi: ' + err.message)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }
    
    loadData();
    
    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, [restaurant?.id])
  
  // Ürün ekle/güncelle - Optimize edilmiş
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      setError(null)
      
      if (!restaurant?.id) {
        throw new Error('Restoran bilgisi bulunamadı')
      }
      
      const productData = {
        name: formData.name,
        description: formData.description || null,
        price: parseFloat(formData.price),
        category_id: formData.category_id || null,
        image_url: formData.image_url || null,
        restaurant_id: restaurant.id,
        is_available: formData.is_available,
        options: formData.options ? formData.options.split(',').map(opt => opt.trim()) : null
      }
      
      let result;
      
      if (editingProduct) {
        // Ürünü güncelle
        result = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id)
          .select('*, categories(*)')
      } else {
        // Yeni ürün ekle
        result = await supabase
          .from('products')
          .insert(productData)
          .select('*, categories(*)')
      }
      
      if (result.error) throw result.error
      
      // Ürünleri yerel olarak güncelle (DB'den tekrar çekmeden)
      if (editingProduct) {
        // Düzenleme durumunda, mevcut ürünü güncelle
        setProducts(prevProducts => 
          prevProducts.map(p => 
            p.id === editingProduct.id ? result.data?.[0] : p
          )
        );
      } else {
        // Yeni ürün durumunda, listeye ekle
        setProducts(prevProducts => [...prevProducts, result.data?.[0]]);
      }
      
      setShowModal(false)
      resetForm()
      
    } catch (err: any) {
      console.error('Ürün kaydedilirken hata:', err)
      setError('Ürün kaydedilemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Kategori ekle - Optimize edilmiş
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      setError(null)
      
      if (!restaurant?.id) {
        throw new Error('Restoran bilgisi bulunamadı')
      }
      
      const newCategory = {
        name: categoryFormData.name,
        type: categoryFormData.type,
        restaurant_id: restaurant.id
      };
      
      const { data, error } = await supabase
        .from('categories')
        .insert(newCategory)
        .select()
      
      if (error) throw error
      
      // Kategorileri yerel olarak güncelle (DB'den tekrar çekmeden)
      if (data && data.length > 0) {
        setCategories(prevCategories => [...prevCategories, data[0]]);
      }
      
      setShowCategoryModal(false)
      setCategoryFormData({
        name: '',
        type: 'product'
      })
      
    } catch (err: any) {
      console.error('Kategori eklenirken hata:', err)
      setError('Kategori eklenemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Ürün sil - Optimize edilmiş
  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return
    
    try {
      // Önce UI'dan kaldır, sonra DB'den sil (optimistic update)
      setProducts(prevProducts => prevProducts.filter(product => product.id !== productId));
      
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)
      
      if (error) {
        // Hata durumunda eski listeyi geri yükle
        console.error('Ürün silinirken hata:', error);
        setError('Ürün silinemedi: ' + error.message);
        
        // Ürünleri yeniden yükle
        const { data } = await supabase
          .from('products')
          .select('*, categories(*)')
          .eq('restaurant_id', restaurant?.id || '');
          
        if (data) setProducts(data);
      }
      
    } catch (err: any) {
      console.error('Ürün silinirken hata:', err)
      setError('Ürün silinemedi: ' + err.message)
    }
  }
  
  // Ürün düzenle
  const handleEditProduct = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      category_id: product.category_id || '',
      image_url: product.image_url || '',
      is_available: product.is_available,
      options: product.options ? product.options.join(', ') : ''
    })
    setShowModal(true)
  }
  
  // Formu sıfırla
  const resetForm = () => {
    setEditingProduct(null)
    setFormData({
      name: '',
      description: '',
      price: '',
      category_id: '',
      image_url: '',
      is_available: true,
      options: ''
    })
  }
  
  // Filtrelenmiş ürünler
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesCategory = selectedCategory ? product.category_id === selectedCategory : true
    
    return matchesSearch && matchesCategory
  })

  return (
    <motion.div {...fadeIn} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center">
          <button 
            onClick={() => navigate('/admin')}
            className="mr-3 p-2 rounded-full bg-slate-800/60 hover:bg-slate-700/60 transition-colors"
            aria-label="Geri dön"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-semibold">Ürün Yönetimi</h1>
        </div>
        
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
            <span>Ürün Ekle</span>
          </button>
        </div>
      </div>
      
      {error && (
        <div className="p-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-200">
          {error}
        </div>
      )}
      
      {/* Filtreleme */}
      <div className="flex flex-col sm:flex-row gap-4">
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
        <div className="relative">
          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(e.target.value || null)}
            className="w-full sm:w-48 pl-4 pr-10 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50 appearance-none"
          >
            <option value="">Tüm Kategoriler</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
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
      
      {/* Ürün Listesi - Mobil Uyumlu Grid */}
      {isLoading ? (
        <div className="p-8 text-center text-slate-400">Yükleniyor...</div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-8 text-center text-slate-400">
          {searchTerm || selectedCategory ? 'Arama kriterlerine uygun ürün bulunamadı' : 'Henüz ürün eklenmemiş'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-1">
          {filteredProducts.map((product) => (
            <motion.div
              key={product.id}
              whileHover={{ scale: 1.02 }}
              className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden flex flex-col"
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
                    <ImageIcon size={40} />
                  </div>
                )}
                
                {/* Kategori badge */}
                {product.category && (
                  <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-md text-xs font-medium text-white truncate max-w-[60%]">
                    {product.category.name}
                  </div>
                )}
                
                {/* Durum badge */}
                <div className={`absolute top-2 right-2 px-2 py-1 rounded-md text-xs font-medium ${
                  product.is_available
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {product.is_available ? 'Aktif' : 'Pasif'}
                </div>
              </div>
              
              <div className="p-3 flex-1 flex flex-col">
                <div className="flex justify-between items-start">
                  <h3 className="font-semibold text-base truncate mr-2">{product.name}</h3>
                  <div className="text-amber-400 font-bold whitespace-nowrap">₺{product.price.toFixed(2)}</div>
                </div>
                
                {product.description && (
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">{product.description}</p>
                )}
                
                {product.options && product.options.length > 0 && (
                  <div className="mt-2">
                    <div className="text-xs font-medium text-slate-500 mb-1">Seçenekler:</div>
                    <div className="flex flex-wrap gap-1 overflow-hidden max-h-[60px]">
                      {product.options.map((option, idx) => (
                        <span 
                          key={idx} 
                          className="px-2 py-1 bg-slate-700/50 rounded-md text-xs text-slate-300 truncate"
                        >
                          {option}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="mt-auto pt-3 flex justify-end space-x-2">
                  <button
                    onClick={() => handleDeleteProduct(product.id)}
                    className="p-2 rounded-md hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    onClick={() => handleEditProduct(product)}
                    className="p-2 rounded-md hover:bg-blue-500/20 text-blue-400"
                  >
                    <Edit size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      
      {/* Ürün Ekleme/Düzenleme Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-slate-800 rounded-2xl border border-white/10 shadow-xl overflow-hidden"
          >
            <div className="flex justify-between items-center p-4 border-b border-white/10">
              <h2 className="text-lg font-semibold">
                {editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün Ekle'}
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 rounded-md hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveProduct} className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Ürün Adı
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                  />
                  <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Açıklama
                </label>
                <div className="relative">
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    rows={3}
                    className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                  />
                  <FileText className="absolute left-3 top-3 text-slate-400" size={18} />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Fiyat
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                  />
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                </div>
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
                  Resim
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.image_url || ''}
                    onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                    placeholder="https://example.com/image.jpg"
                    className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                  />
                  <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                </div>
                <div className="mt-2">
                  <label className="flex items-center justify-center w-full h-12 px-4 py-2 bg-slate-700/50 border border-dashed border-white/30 rounded-xl text-white hover:bg-slate-700/70 cursor-pointer transition-colors">
                    <ImageIcon className="mr-2" size={18} />
                    <span className="text-sm">Galeriden Resim Seç</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            // Dosya adını benzersiz yap
                            const fileExt = file.name.split('.').pop();
                            const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
                            const filePath = `product-images/${fileName}`;
                            
                            // Resim yükleme işlemi
                            console.log('Resim yükleniyor:', fileName);
                            
                            // Dosyayı base64'e dönüştür ve localStorage'a kaydet
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              try {
                                // Base64 formatında resim verisi
                                const base64Data = reader.result as string;
                                
                                // Benzersiz bir key ile localStorage'a kaydet
                                const imageKey = `product_image_${fileName}`;
                                localStorage.setItem(imageKey, base64Data);
                                
                                // Form state'i güncelle - localStorage URL'si kullan
                                const localUrl = `data:image/png;base64,${base64Data.split(',')[1]}`;
                                setFormData({...formData, image_url: localUrl});
                              } catch (err) {
                                console.error('Resim dönüştürme hatası:', err);
                                // Hata durumunda placeholder kullan
                                setFormData({...formData, image_url: 'https://placehold.co/400x300/png'});
                              }
                            };
                            reader.readAsDataURL(file);
                            
                            // Form state'i güncelleme işlemi reader.onloadend içinde yapılıyor
                          } catch (err) {
                            console.error('Resim yükleme hatası:', err);
                            alert('Resim yüklenirken bir hata oluştu.');
                          }
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Seçenekler (virgülle ayırın)
                </label>
                <input
                  type="text"
                  value={formData.options}
                  onChange={(e) => setFormData({...formData, options: e.target.value})}
                  placeholder="Örn: Acılı, Acısız, Büyük Boy"
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_available"
                  checked={formData.is_available}
                  onChange={(e) => setFormData({...formData, is_available: e.target.checked})}
                  className="h-4 w-4 text-blue-500 rounded focus:ring-blue-500 bg-slate-700 border-white/30"
                />
                <label htmlFor="is_available" className="ml-2 text-sm text-slate-300">
                  Aktif
                </label>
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
                  {isLoading ? 'Kaydediliyor...' : (editingProduct ? 'Güncelle' : 'Ürün Ekle')}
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
              <h2 className="text-lg font-semibold">Yeni Kategori Ekle</h2>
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