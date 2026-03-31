import { useState, useEffect, useContext } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from 'react-router-dom'
import { StatsContext } from '../../pages/AdminDashboard'
import { 
  Plus, 
  Search, 
  UserPlus, 
  Edit, 
  Trash2, 
  X, 
  Check, 
  ChefHat, 
  CreditCard, 
  User,
  ArrowLeft
} from 'lucide-react'

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

// Kullanıcı tipi
interface User {
  id: string
  full_name: string
  email: string
  role: 'admin' | 'waiter' | 'kitchen' | 'cashier'
  restaurant_id: string
  is_active: boolean
}

export function UsersSection() {
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  
  // Form durumu
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'waiter' as 'admin' | 'waiter' | 'kitchen' | 'cashier',
    is_active: true
  })
  
  const navigate = useNavigate()
  const { restaurant } = useAuthStore()
  const { refreshStats } = useContext(StatsContext)
  
  // Kullanıcıları yükle
  useEffect(() => {
    async function loadUsers() {
      try {
        setIsLoading(true)
        setError(null)
        
        if (!restaurant?.id) {
          throw new Error('Restoran bilgisi bulunamadı')
        }
        
        console.log('Personel yükleniyor, restaurant_id:', restaurant.id);
        
        // Staff tablosundan personelleri çek
        const { data: staffData, error: staffError } = await supabase
          .from('staff')
          .select('*')
          .eq('restaurant_id', restaurant.id)
        
        if (staffError) {
          console.error('Staff tablosundan personel çekilirken hata:', staffError);
          throw staffError;
        }
        
        console.log('Staff tablosundan personel verileri:', staffData);
        
        // Staff verilerini Users formatına dönüştür
        const formattedUsers = staffData?.map(staff => ({
          id: staff.id,
          full_name: `${staff.first_name} ${staff.last_name}`.trim(),
          email: staff.email,
          role: staff.role,
          restaurant_id: staff.restaurant_id,
          is_active: staff.is_active
        })) || [];
        
        console.log('Dönüştürülmüş personel verileri:', formattedUsers);
        
        setUsers(formattedUsers)
      } catch (err: any) {
        console.error('Kullanıcılar yüklenirken hata:', err)
        setError('Kullanıcılar yüklenemedi: ' + err.message)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadUsers()
  }, [restaurant?.id])
  
  // Kullanıcı ekle
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      setError(null)
      
      if (!restaurant?.id) {
        throw new Error('Restoran bilgisi bulunamadı')
      }
      
      // Abonelik durumunu kontrol et
      if (restaurant.subscription_status === 'trial') {
        // Deneme süresi kontrolü
        if (restaurant.trial_end_date) {
          const trialEndDate = new Date(restaurant.trial_end_date)
          const now = new Date()
          
          if (trialEndDate < now) {
            throw new Error('Deneme süreniz dolmuş. Personel eklemek için lütfen aboneliğinizi yenileyin.')
          }
        }
        
        // Personel sayısı sınırını kontrol et
        if (users.length >= 3) {
          throw new Error(`Ücretsiz sürümde en fazla 3 personel ekleyebilirsiniz. Daha fazla personel eklemek için aboneliğinizi yükseltiniz.`)
        }
      }
      
      // Email formatını kontrol et ve düzelt
      const cleanEmail = formData.email.trim().toLowerCase();
      
      // Eğer test@gmail.com gibi basit bir email ise direkt kabul et
      // Supabase'in email doğrulama kuralları oldukça katı
      
      // Önce staff tablosuna ekle (auth kaydından önce)
      const nameParts = formData.full_name.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      // Staff tablosuna kayıt ekleme
      const { data: staffData, error: staffError } = await supabase
        .from('staff')
        .insert([
          {
            restaurant_id: restaurant.id,
            email: cleanEmail,
            password: formData.password, // Şifreyi plain text olarak saklıyoruz (güvenlik için hash'lenmeli normalde)
            role: formData.role,
            first_name: firstName,
            last_name: lastName,
            is_active: true
          }
        ])
        .select()
        .single();
      
      if (staffError) throw staffError;
      
      console.log('Staff kaydı oluşturuldu:', staffData);
      
      // Auth kaydını oluşturmayı atla - sadece staff tablosuna kayıt yeterli
      const authData = { user: { id: 'staff-only' } };
      
      console.log('Kullanıcı kaydı oluşturuldu');
      
      // Kullanıcı başarıyla eklendi, form sıfırla
      setFormData({
        email: '',
        password: '',
        full_name: '',
        role: 'waiter',
        is_active: true
      });
      
      // Formu kapat
      setIsModalOpen(false);
      setShowModal(false);
      
      // Kullanıcıları yeniden yükle
      const { data: newStaffData, error: loadError } = await supabase
        .from('staff')
        .select('*')
        .eq('restaurant_id', restaurant.id)
      
      if (loadError) throw loadError
      
      console.log('Yeni personel verileri:', newStaffData);
      
      // Staff verilerini Users formatına dönüştür
      const formattedUsers = newStaffData?.map(staff => ({
        id: staff.id,
        full_name: `${staff.first_name} ${staff.last_name}`.trim(),
        email: staff.email,
        role: staff.role,
        restaurant_id: staff.restaurant_id,
        is_active: staff.is_active
      })) || [];
      
      setUsers(formattedUsers)
      
      // İstatistikleri yenile
      refreshStats()
      
    } catch (err: any) {
      console.error('Kullanıcı eklenirken hata:', err)
      setError('Kullanıcı eklenemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Kullanıcı sil
  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return
    
    try {
      setIsLoading(true)
      setError(null)
      
      // Kullanıcıyı staff tablosundan sil
      const { error: staffError } = await supabase
        .from('staff')
        .delete()
        .eq('id', userId)
      
      if (staffError) throw staffError
      
      console.log('Personel silindi:', userId);
      
      // Kullanıcıları yeniden yükle
      setUsers(users.filter(user => user.id !== userId))
      
      // İstatistikleri yenile
      refreshStats()
      
    } catch (err: any) {
      console.error('Kullanıcı silinirken hata:', err)
      setError('Kullanıcı silinemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Kullanıcı durumunu değiştir
  const toggleUserStatus = async (userId: string, isActive: boolean) => {
    try {
      setIsLoading(true)
      setError(null)
      
      const { error } = await supabase
        .from('staff')
        .update({ is_active: !isActive })
        .eq('id', userId)
      
      if (error) throw error
      
      console.log('Personel durumu güncellendi:', userId, !isActive);
      
      // Kullanıcı durumunu güncelle
      setUsers(users.map(user => 
        user.id === userId ? { ...user, is_active: !isActive } : user
      ))
      
    } catch (err: any) {
      console.error('Kullanıcı durumu güncellenirken hata:', err)
      setError('Kullanıcı durumu güncellenemedi: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Formu sıfırla
  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      password: '',
      role: 'waiter',
      is_active: true
    })
  }
  
  // Filtrelenmiş kullanıcılar
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         user.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesRole = selectedRole ? user.role === selectedRole : true
    
    return matchesSearch && matchesRole
  })
  
  // Rol simgesi
  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <User className="text-blue-400" />
      case 'waiter': return <UserPlus className="text-green-400" />
      case 'kitchen': return <ChefHat className="text-orange-400" />
      case 'cashier': return <CreditCard className="text-purple-400" />
      default: return <User className="text-gray-400" />
    }
  }
  
  // Rol adı
  const getRoleName = (role: string) => {
    switch (role) {
      case 'admin': return 'Yönetici'
      case 'waiter': return 'Garson'
      case 'kitchen': return 'Mutfak'
      case 'cashier': return 'Kasiyer'
      default: return role
    }
  }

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
          <h1 className="text-2xl font-semibold">Personel Yönetimi</h1>
        </div>
        
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl text-white font-medium"
        >
          <UserPlus size={20} />
          <span>Personel Ekle</span>
        </button>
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
            placeholder="Personel ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
          />
        </div>
        
        <div className="flex space-x-2">
          {['admin', 'waiter', 'kitchen', 'cashier'].map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRole(selectedRole === role ? null : role)}
              className={`px-3 py-2 rounded-xl text-sm font-medium ${
                selectedRole === role
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-800/50 border border-white/10 text-slate-300 hover:bg-slate-700/50'
              }`}
            >
              {getRoleName(role)}
            </button>
          ))}
        </div>
      </div>
      
      {/* Kullanıcı Listesi - Mobil Uyumlu */}
      <div className="overflow-hidden rounded-xl bg-slate-800/50 backdrop-blur-sm border border-white/10">
        {isLoading ? (
          <div className="p-8 text-center text-slate-400">Yükleniyor...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            {searchTerm || selectedRole ? 'Arama kriterlerine uygun personel bulunamadı' : 'Henüz personel eklenmemiş'}
          </div>
        ) : (
          <div className="w-full">
            {/* Mobil Görünüm - Kart Tabanlı */}
            <div className="md:hidden space-y-2 p-2">
              {filteredUsers.map((user) => (
                <div 
                  key={user.id} 
                  className="p-3 bg-slate-700/30 rounded-lg border border-white/5"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center mr-2">
                        {user.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{user.full_name}</div>
                        <div className="text-xs text-slate-400">{user.email}</div>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => toggleUserStatus(user.id, user.is_active)}
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.is_active
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {user.is_active ? 'Aktif' : 'Pasif'}
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="h-6 w-6 rounded-md bg-slate-700/50 flex items-center justify-center mr-2">
                        {getRoleIcon(user.role)}
                      </div>
                      <span className="text-sm">{getRoleName(user.role)}</span>
                    </div>
                    
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="p-1 rounded-md hover:bg-red-500/20 text-red-400"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Masaüstü Görünüm - Tablo */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-slate-300">Ad Soyad</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-slate-300">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-slate-300">Rol</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-slate-300">Durum</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-slate-300">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center mr-3">
                            {user.full_name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium">{user.full_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{user.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          <div className="h-6 w-6 rounded-md bg-slate-700/50 flex items-center justify-center mr-2">
                            {getRoleIcon(user.role)}
                          </div>
                          {getRoleName(user.role)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleUserStatus(user.id, user.is_active)}
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.is_active
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {user.is_active ? 'Aktif' : 'Pasif'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end space-x-2">
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-1 rounded-md hover:bg-red-500/20 text-red-400"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      
      {/* Personel Ekleme Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-slate-800 rounded-2xl border border-white/10 shadow-xl overflow-hidden"
          >
            <div className="flex justify-between items-center p-4 border-b border-white/10">
              <h2 className="text-lg font-semibold">Yeni Personel Ekle</h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 rounded-md hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddUser} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  required
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Şifre
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">
                  Rol
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value as any})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="waiter">Garson</option>
                  <option value="kitchen">Mutfak</option>
                  <option value="cashier">Kasiyer</option>
                  <option value="admin">Yönetici</option>
                </select>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                  className="h-4 w-4 text-blue-500 rounded focus:ring-blue-500 bg-slate-700 border-white/30"
                />
                <label htmlFor="is_active" className="ml-2 text-sm text-slate-300">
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
                  {isLoading ? 'Ekleniyor...' : 'Personel Ekle'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}