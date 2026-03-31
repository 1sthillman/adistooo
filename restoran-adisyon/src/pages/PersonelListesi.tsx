import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { Edit, Trash2, Search, Filter, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Staff {
  id: string
  first_name: string
  last_name: string
  email: string
  role: string
  phone?: string
  is_active: boolean
  created_at: string
}

export function PersonelListesi() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<string | null>(null)
  
  const { restaurant } = useAuthStore()
  
  // Personel listesini yükle
  useEffect(() => {
    const loadStaff = async () => {
      if (!restaurant?.id) return
      
      setIsLoading(true)
      setError(null)
      
      try {
        // Restoran bağlamını ayarla
        await supabase.rpc('set_restaurant_context', {
          restaurant_id: restaurant.id
        }).then(null, err => {
          console.warn('Restoran bağlamı ayarlanamadı:', err)
        })
        
        // Personel listesini çek
        const { data, error } = await supabase
          .from('staff')
          .select('*')
          .eq('restaurant_id', restaurant.id)
          .order('created_at', { ascending: false })
        
        if (error) throw error
        
        setStaff(data || [])
      } catch (err: any) {
        console.error('Personel listesi yüklenirken hata:', err)
        setError('Personel listesi yüklenirken bir hata oluştu')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadStaff()
  }, [restaurant?.id])
  
  // Personel silme
  const handleDeleteStaff = async (id: string) => {
    if (!confirm('Bu personeli silmek istediğinize emin misiniz?')) {
      return
    }
    
    try {
      const { error } = await supabase
        .from('staff')
        .delete()
        .eq('id', id)
      
      if (error) throw error
      
      // Listeden kaldır
      setStaff(staff.filter(s => s.id !== id))
    } catch (err: any) {
      console.error('Personel silinirken hata:', err)
      alert('Personel silinirken bir hata oluştu')
    }
  }
  
  // Filtrelenmiş personel listesi
  const filteredStaff = staff.filter(s => {
    const matchesSearch = searchTerm 
      ? `${s.first_name} ${s.last_name} ${s.email}`.toLowerCase().includes(searchTerm.toLowerCase())
      : true
    
    const matchesRole = roleFilter
      ? s.role === roleFilter
      : true
    
    return matchesSearch && matchesRole
  })
  
  // Rol adını formatla
  const formatRole = (role: string) => {
    switch (role) {
      case 'admin': return 'Yönetici'
      case 'waiter': return 'Garson'
      case 'cashier': return 'Kasiyer'
      case 'kitchen': return 'Mutfak'
      default: return role
    }
  }
  
  // Rol rengini belirle
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-purple-600'
      case 'waiter': return 'bg-blue-600'
      case 'cashier': return 'bg-green-600'
      case 'kitchen': return 'bg-orange-600'
      default: return 'bg-gray-600'
    }
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Personel Listesi</h1>
            <p className="mt-2 text-gray-400">{restaurant?.name || 'Restoran'} personellerini yönetin</p>
          </div>
          
          <Link
            to="/personel-ekle"
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg flex items-center hover:from-purple-700 hover:to-pink-700 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Personel Ekle
          </Link>
        </div>
        
        {error && (
          <div className="mb-6 p-4 bg-red-600/30 border border-red-500 rounded-lg text-white">
            {error}
          </div>
        )}
        
        {/* Arama ve Filtreleme */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Personel ara..."
              className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
            />
          </div>
          
          <div className="relative min-w-[180px]">
            <Filter className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <select
              value={roleFilter || ''}
              onChange={(e) => setRoleFilter(e.target.value || null)}
              className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white appearance-none focus:outline-none focus:border-purple-500"
            >
              <option value="">Tüm Roller</option>
              <option value="admin">Yönetici</option>
              <option value="waiter">Garson</option>
              <option value="cashier">Kasiyer</option>
              <option value="kitchen">Mutfak</option>
            </select>
          </div>
        </div>
        
        {/* Personel Listesi */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl overflow-hidden border border-white/10">
          {isLoading ? (
            <div className="p-8 text-center text-gray-400">
              <div className="animate-spin w-8 h-8 border-t-2 border-b-2 border-purple-500 rounded-full mx-auto mb-4"></div>
              Personel listesi yükleniyor...
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              {searchTerm || roleFilter ? 'Arama kriterlerine uygun personel bulunamadı' : 'Henüz personel eklenmemiş'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-black/30">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Ad Soyad</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Telefon</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Rol</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Durum</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredStaff.map((person) => (
                    <tr key={person.id} className="hover:bg-white/5">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="font-medium text-white">{person.first_name} {person.last_name}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {person.email}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {person.phone || '-'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(person.role)} text-white`}>
                          {formatRole(person.role)}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${person.is_active ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'}`}>
                          {person.is_active ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          className="text-purple-400 hover:text-purple-300 mr-3"
                          onClick={() => alert('Düzenleme özelliği yakında eklenecek')}
                        >
                          <Edit className="w-5 h-5" />
                          <span className="sr-only">Düzenle</span>
                        </button>
                        <button
                          className="text-red-400 hover:text-red-300"
                          onClick={() => handleDeleteStaff(person.id)}
                        >
                          <Trash2 className="w-5 h-5" />
                          <span className="sr-only">Sil</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PersonelListesi




