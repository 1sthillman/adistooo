import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { Eye, EyeOff, Mail, User, Phone, Check, AlertCircle } from 'lucide-react'

interface Restaurant {
  id: string
  name: string
}

export function PersonelEkle() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<'admin' | 'waiter' | 'cashier' | 'kitchen'>('waiter')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>('')
  
  const { user, restaurant: currentRestaurant } = useAuthStore()
  
  // Restoranları yükle
  useEffect(() => {
    const loadRestaurants = async () => {
      try {
        const { data, error } = await supabase
          .from('restaurants')
          .select('id, name')
          .order('name')
        
        if (error) throw error
        
        if (data) {
          setRestaurants(data)
          
          // Eğer kullanıcı bir restorana bağlıysa, o restoranı seç
          if (currentRestaurant?.id) {
            setSelectedRestaurant(currentRestaurant.id)
          } else if (data.length > 0) {
            setSelectedRestaurant(data[0].id)
          }
        }
      } catch (err) {
        console.error('Restoranlar yüklenirken hata:', err)
      }
    }
    
    loadRestaurants()
  }, [currentRestaurant])
  
  // Form gönderme
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!firstName || !lastName || !email || !password || !role || !selectedRestaurant) {
      setError('Lütfen tüm alanları doldurunuz')
      return
    }
    
    setIsLoading(true)
    setError(null)
    setSuccess(null)
    
    try {
      // Personel oluştur
      const { data: staffData, error: staffError } = await supabase
        .from('staff')
        .insert([
          {
            restaurant_id: selectedRestaurant,
            first_name: firstName,
            last_name: lastName,
            email: email.toLowerCase(),
            password: password,
            role: role,
            phone: phone || null,
            is_active: true,
            created_by: user?.id || null
          }
        ])
        .select()
      
      if (staffError) throw staffError
      
      // Başarılı mesajı
      setSuccess(`${firstName} ${lastName} personeli başarıyla eklendi!`)
      
      // Formu temizle
      setFirstName('')
      setLastName('')
      setEmail('')
      setPassword('')
      setPhone('')
      setRole('waiter')
      
    } catch (err: any) {
      console.error('Personel eklenirken hata:', err)
      
      if (err.message.includes('duplicate key')) {
        setError('Bu email adresi zaten kullanılıyor')
      } else {
        setError(err.message || 'Personel eklenirken bir hata oluştu')
      }
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Personel Ekle</h1>
          <p className="mt-2 text-gray-400">Restoranınız için yeni personel ekleyin</p>
        </div>
        
        <div className="bg-white/10 backdrop-blur-md p-6 rounded-xl shadow-lg border border-white/10">
          {error && (
            <div className="mb-6 p-4 bg-red-600/30 border border-red-500 rounded-lg text-white flex items-start">
              <AlertCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          
          {success && (
            <div className="mb-6 p-4 bg-green-600/30 border border-green-500 rounded-lg text-white flex items-start">
              <Check className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Restoran seçimi */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Restoran</label>
              <select
                value={selectedRestaurant}
                onChange={(e) => setSelectedRestaurant(e.target.value)}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                required
              >
                <option value="">Restoran Seçin</option>
                {restaurants.map((restaurant) => (
                  <option key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Ad ve Soyad */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Ad</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="Ad"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Soyad</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="Soyad"
                  required
                />
              </div>
            </div>
            
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="personel@email.com"
                  required
                />
              </div>
            </div>
            
            {/* Şifre */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Şifre</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="Şifre"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            
            {/* Telefon */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Telefon (Opsiyonel)</label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="05XX XXX XX XX"
                />
              </div>
            </div>
            
            {/* Rol seçimi */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Personel Rolü</label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`p-3 rounded-lg flex flex-col items-center justify-center transition-all ${
                    role === 'admin'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-gray-300'
                  }`}
                >
                  <span className="text-xs font-medium">Yönetici</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('waiter')}
                  className={`p-3 rounded-lg flex flex-col items-center justify-center transition-all ${
                    role === 'waiter'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-gray-300'
                  }`}
                >
                  <span className="text-xs font-medium">Garson</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('cashier')}
                  className={`p-3 rounded-lg flex flex-col items-center justify-center transition-all ${
                    role === 'cashier'
                      ? 'bg-green-600 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-gray-300'
                  }`}
                >
                  <span className="text-xs font-medium">Kasiyer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('kitchen')}
                  className={`p-3 rounded-lg flex flex-col items-center justify-center transition-all ${
                    role === 'kitchen'
                      ? 'bg-orange-600 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-gray-300'
                  }`}
                >
                  <span className="text-xs font-medium">Mutfak</span>
                </button>
              </div>
            </div>
            
            {/* Gönder butonu */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg font-medium text-white hover:from-purple-700 hover:to-pink-700 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
              {isLoading ? "Ekleniyor..." : "Personel Ekle"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default PersonelEkle








