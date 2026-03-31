import { useState, useEffect } from 'react'
import { useAuthStore } from '../../stores/authStore'
import { supabase } from '../../lib/supabase'

interface Category {
  id: string
  name: string
  type: 'product' | 'table'
  subcategories?: string[]
}

interface CategoriesModalProps {
  isOpen: boolean
  onClose: () => void
  onCategorySelect?: (category: Category) => void
  type: 'product' | 'table'
}

export function CategoriesModal({ isOpen, onClose, onCategorySelect, type }: CategoriesModalProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [newCategoryName, setNewCategoryName] = useState('')
  const { restaurant } = useAuthStore()

  // Kategorileri yükle - Optimize edilmiş
  useEffect(() => {
    let isMounted = true;
    
    const loadCategories = async () => {
      if (!restaurant || !isOpen) return
      
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .eq('restaurant_id', restaurant.id)
          .eq('type', type)
          
        if (error) throw error
        if (isMounted) {
          setCategories(data || [])
        }
      } catch (error) {
        console.error('Kategoriler yüklenirken hata:', error)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }
    
    loadCategories()
    
    return () => {
      isMounted = false;
    }
  }, [isOpen, restaurant, type])

  // Kategori ekleme - Optimize edilmiş
  const handleAddCategory = async () => {
    if (!newCategoryName.trim() || !restaurant) return
    
    // Optimistik UI güncellemesi için geçici ID
    const tempId = `temp-${Date.now()}`;
    const tempCategory = {
      id: tempId,
      restaurant_id: restaurant.id,
      name: newCategoryName.trim(),
      type,
      subcategories: []
    };
    
    // Önce UI'ı güncelle
    setCategories(prev => [...prev, tempCategory]);
    setNewCategoryName('');
    
    try {
      // Sonra API çağrısı yap
      const { data, error } = await supabase
        .from('categories')
        .insert([{
          restaurant_id: restaurant.id,
          name: tempCategory.name,
          type,
          subcategories: []
        }])
        .select()
        
      if (error) throw error
      
      // Başarılı olursa, geçici kategoriyi gerçek veri ile değiştir
      setCategories(prev => prev.map(cat => 
        cat.id === tempId ? data[0] : cat
      ));
    } catch (error) {
      console.error('Kategori eklenirken hata:', error);
      // Hata durumunda geçici kategoriyi kaldır
      setCategories(prev => prev.filter(cat => cat.id !== tempId));
      // Kullanıcı girdisini geri yükle
      setNewCategoryName(tempCategory.name);
    }
  }

  // Kategori silme - Optimize edilmiş
  const handleDeleteCategory = async (id: string) => {
    // Geçici olarak kategoriyi sakla
    const categoryToDelete = categories.find(cat => cat.id === id);
    if (!categoryToDelete) return;
    
    // Önce UI'dan kaldır (optimistic update)
    setCategories(prev => prev.filter(cat => cat.id !== id));
    
    try {
      // İlişkili ürünleri kontrol et
      const { count, error: countError } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', id);
        
      if (countError) throw countError;
      
      if (count && count > 0) {
        // Ürünler varsa kategoriyi silme ve UI'ı geri yükle
        alert(`Bu kategoriye ait ${count} ürün bulunduğu için silinemez.`);
        setCategories(prev => [...prev, categoryToDelete]);
        return;
      }
      
      // Ürün yoksa kategoriyi sil
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);
        
      if (error) {
        throw error;
      }
      
    } catch (error) {
      console.error('Kategori silinirken hata:', error);
      // Hata durumunda kategoriyi geri ekle
      setCategories(prev => [...prev, categoryToDelete]);
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white/90 backdrop-blur-md p-6 rounded-xl w-full max-w-md shadow-2xl border border-white/20 overflow-y-auto max-h-[90vh]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
            {type === 'product' ? 'Ürün Kategorileri' : 'Masa Kategorileri'}
          </h3>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Yeni kategori ekleme */}
        <div className="flex flex-col sm:flex-row gap-2 mb-6">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Yeni kategori adı"
            className="flex-1 px-4 py-3 border border-white/30 bg-white/10 backdrop-blur-sm rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800"
          />
          <button
            onClick={handleAddCategory}
            disabled={loading || !newCategoryName.trim()}
            className="btn-primary px-5 py-3 rounded-lg shadow-lg transform transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            Ekle
          </button>
        </div>
        
        {loading ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {categories.length === 0 ? (
              <p className="text-center text-gray-500 py-4">Henüz kategori eklenmemiş.</p>
            ) : (
              categories.map(category => (
                <div 
                  key={category.id} 
                  className="flex items-center justify-between p-3 hover:bg-blue-50/50 rounded-lg transition-all mb-1 border border-transparent hover:border-blue-100"
                >
                  <span 
                    className="flex-1 cursor-pointer font-medium"
                    onClick={() => onCategorySelect && onCategorySelect(category)}
                  >
                    {category.name}
                  </span>
                  <button
                    onClick={() => handleDeleteCategory(category.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-full transition-all"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        )}
        
        <div className="mt-6">
          <button
            onClick={onClose}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all font-medium text-gray-700 shadow-sm"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  )
}
