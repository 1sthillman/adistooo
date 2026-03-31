import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '../stores/authStore'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Store } from 'lucide-react'
import { GlassCard } from '../components/ui/GlassCard'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// Form doğrulama şemaları
const loginSchema = z.object({
  email: z.string().email('Geçerli bir email giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  userType: z.enum(['admin', 'waiter', 'cashier', 'kitchen']),
  specificRole: z.string().optional()
})

const registerSchema = z.object({
  email: z.string().email('Geçerli bir email giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  restaurantName: z.string().min(3, 'Restoran adı en az 3 karakter olmalıdır'),
  phone: z.string().optional(),
  fullName: z.string().min(3, 'Ad Soyad en az 3 karakter olmalıdır')
})

type LoginFormValues = z.infer<typeof loginSchema>
type RegisterFormValues = z.infer<typeof registerSchema>

export function Login() {
  const navigate = useNavigate()
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  
  const { login, register: registerUser } = useAuthStore()
  
  // Özel admin giriş kontrolü
  const handleBankAdminLogin = async () => {
    setError(null)
    setIsLoading(true)
    
    try {
      // Önce mevcut oturumu temizle
      await supabase.auth.signOut()
      
      // Doğrudan staff tablosuna kaydedelim
      const { data: existingStaff, error: staffCheckError } = await supabase
        .from('staff')
        .select('*')
        .eq('email', 'adistoww@gmail.com')
        .maybeSingle()
      
      if (!existingStaff) {
        // Önce bir restaurant kaydı oluştur
        const { data: restaurant, error: restaurantError } = await supabase
          .from('restaurants')
          .insert({
            name: 'Havale Yönetim',
            email: 'adistoww@gmail.com',
            subscription_status: 'active',
            max_tables: 10
          })
          .select()
          .single()
        
        if (restaurantError) {
          console.error('Restaurant oluşturma hatası:', restaurantError)
        } else {
          // Şimdi staff kaydı oluştur
          const { error: staffError } = await supabase
            .from('staff')
            .insert({
              restaurant_id: restaurant.id,
              email: 'adistoww@gmail.com',
              password: 'adistoo2024',
              role: 'admin',
              first_name: 'Havale',
              last_name: 'Yönetici',
              is_active: true
            })
          
          if (staffError) {
            console.error('Staff oluşturma hatası:', staffError)
          }
        }
      }
      
      // Auth kullanıcısı oluştur
      try {
        const { data: authUser, error: authError } = await supabase.auth.signUp({
          email: 'adistoww@gmail.com',
          password: 'adistoo2024'
        })
        
        if (authError && !authError.message.includes('already registered')) {
          console.log('Auth kullanıcı oluşturma hatası:', authError)
        }
      } catch (e) {
        console.log('Auth kayıt hatası:', e)
      }
      
      // Giriş yap - önce staff tablosundan
      const { data: staffData, error: staffLoginError } = await supabase
        .from('staff')
        .select('*')
        .eq('email', 'adistoww@gmail.com')
        .eq('password', 'adistoo2024')
        .single()
      
      if (staffData) {
        console.log('Staff tablosundan giriş başarılı:', staffData)
        
        // Kullanıcı bilgilerini oluştur
        const userData = {
          id: staffData.id,
          restaurant_id: staffData.restaurant_id,
          email: staffData.email,
          role: staffData.role,
          full_name: `${staffData.first_name} ${staffData.last_name}`.trim(),
          is_active: staffData.is_active,
          created_at: staffData.created_at
        }
        
        // LocalStorage'a kaydet
        localStorage.setItem('current_restaurant_id', staffData.restaurant_id)
        localStorage.setItem('user_email', staffData.email)
        
        // Auth ile de giriş yapmayı dene
        try {
          await supabase.auth.signInWithPassword({
            email: 'adistoww@gmail.com',
            password: 'adistoo2024'
          })
        } catch (e) {
          console.log('Auth giriş hatası (önemli değil):', e)
        }
        
        // Yönlendirme yap
        window.location.href = '/admin/bank-transfers'
        return
      }
      
      // Staff tablosundan giriş başarısız olduysa, auth ile dene
      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'adistoww@gmail.com',
        password: 'adistoo2024'
      })
      
      if (error) throw error
      
      if (data?.user) {
        console.log('Auth ile giriş başarılı:', data.user)
        
        // Yönlendirme yap
        window.location.href = '/admin/bank-transfers'
      } else {
        throw new Error('Giriş yapılamadı')
      }
    } catch (error: any) {
      console.error('Havale admin giriş hatası:', error)
      setError('Havale yönetici girişi yapılamadı: ' + error.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Login formu için
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      userType: 'admin',
      specificRole: ''
    },
  })
  
  // Register formu için
  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      restaurantName: '',
      phone: '',
      fullName: '',
    },
  })

  // Login işlemi
  const handleLogin = async (data: any) => {
    setError(null)
    setIsLoading(true)
    try {
      console.log('Giriş denemesi başlatılıyor:', data.email, data.userType)
      
      // Havale yöneticisi için özel kontrol
      if (data.email === 'adistoww@gmail.com' && data.password === 'adistoo2024') {
        console.log('Havale yöneticisi girişi algılandı')
        
        // Havale yöneticisi için özel giriş yöntemi
        const result = await login(data.email, data.password, 'admin') as any
        
        if (result?.redirectTo) {
          console.log(`Havale yöneticisi yönlendiriliyor: ${result.redirectTo}`)
          window.location.href = result.redirectTo
          return
        }
      }
      
      // Normal giriş işlemi
      const result = await login(data.email, data.password, data.userType) as any
      
      // Kullanıcı bilgisi doğrudan login fonksiyonundan alınıyor
      const user = result?.user
      
      if (user) {
        console.log('Giriş başarılı, kullanıcı rolü:', user.role)
        
        // Doğrudan yönlendirme yap - window.location.href kullanarak tam sayfa yenileme ile yönlendir
        let redirectPath = '/dashboard';
        
        switch (user.role) {
          case 'admin':
            redirectPath = '/dashboard'
            break
          case 'cashier':
            redirectPath = '/cashier'
            break
          case 'waiter':
            redirectPath = '/waiter'
            break
          case 'kitchen':
            redirectPath = '/kitchen'
            break
        }
        
        console.log(`Yönlendiriliyor: ${redirectPath}`)
        
        // Tam sayfa yenileme ile yönlendir
        window.location.href = redirectPath
      } else {
        console.warn('Kullanıcı bilgisi alınamadı, varsayılan yönlendirme yapılıyor')
        window.location.href = '/dashboard'
      }
    } catch (err: any) {
      console.error('Giriş hatası detayları:', err)
      setError(err.message || 'Giriş yapılırken bir hata oluştu. Bilgilerinizi kontrol ediniz.')
    } finally {
      setIsLoading(false)
    }
  }
  
  // Kayıt işlemi
  const handleRegister = async (data: any) => {
    console.log("handleRegister fonksiyonu çağrıldı", data);
    
    // Form validasyonu
    if (!data.email || !data.password || !data.restaurantName) {
      setError("Lütfen tüm alanları doldurun");
      return;
    }
    
    setError(null)
    setIsLoading(true)
    
    try {
      console.log('Kayıt formu gönderiliyor:', data)
      
      // registerUser fonksiyonunu çağır
      const result = await registerUser(data.email, data.password, data.restaurantName, data.fullName || data.restaurantName, data.phone || '')
      console.log('Kayıt işlemi sonucu:', result)
      
      console.log('Kayıt başarılı, yönlendiriliyor')
      // Sayfayı tamamen yeniden yükle - bu sayede tüm state sıfırlanır ve yeni restoran ID ile başlanır
      window.location.href = '/dashboard?new=1&t=' + new Date().getTime()
    } catch (err: any) {
      console.error('Kayıt hatası detayları:', err)
      setError(err.message || 'Kayıt olurken bir hata oluştu. Lütfen farklı bir email adresi deneyiniz.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="absolute inset-0 opacity-30" style={{ 
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` 
        }}></div>
      </div>

      {/* Floating Elements */}
      <motion.div
        animate={{ y: [0, -20, 0], rotate: [0, 5, 0] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="absolute top-20 left-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20"
      />
      <motion.div
        animate={{ y: [0, 20, 0], rotate: [0, -5, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute bottom-20 right-10 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20"
      />
      
      <div className="relative z-10 flex items-center justify-center min-h-screen px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <GlassCard className="p-8 md:p-10">
            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", duration: 0.5 }}
                className="mx-auto mb-4 w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center"
              >
                <Store className="w-10 h-10 text-white" />
              </motion.div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Restoran Adisyon
              </h1>
              <p className="text-gray-400 mt-2">
                {isRegister ? 'Yeni restoranınızı oluşturun' : 'Hesabınıza giriş yapın'}
              </p>
            </div>
            
            {error && (
              <div className="bg-red-900/30 backdrop-blur-sm border border-red-500/30 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm">
                {error}
              </div>
            )}

            {isRegister ? (
              // Kayıt Formu
              <form onSubmit={(e) => {
                e.preventDefault();
                console.log("Form submit edildi");
                const formData = registerForm.getValues();
                console.log("Form verileri:", formData);
                handleRegister(formData);
              }} className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      {...registerForm.register('restaurantName')}
                      placeholder="Restoran Adı"
                      className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                    />
                    {registerForm.formState.errors.restaurantName && (
                      <p className="text-red-400 text-sm mt-1">{registerForm.formState.errors.restaurantName.message}</p>
                    )}
                  </div>
                </motion.div>
                
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type="text" 
                    {...registerForm.register('email')}
                    placeholder="Email adresiniz (örn: ornek@domain.com)"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                  {registerForm.formState.errors.email && (
                    <p className="text-red-400 text-sm mt-1">{registerForm.formState.errors.email.message}</p>
                  )}
                </div>
                
                <div className="relative">
                  <User className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    {...registerForm.register('fullName')}
                    placeholder="Ad Soyad"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                  {registerForm.formState.errors.fullName && (
                    <p className="text-red-400 text-sm mt-1">{registerForm.formState.errors.fullName.message}</p>
                  )}
                </div>
                
                <div className="relative">
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-3 top-3 w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                  <input
                    type="tel"
                    {...registerForm.register('phone')}
                    placeholder="Telefon numarası (isteğe bağlı)"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                </div>
                
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...registerForm.register('password')}
                    placeholder="Şifreniz"
                    className="w-full pl-12 pr-12 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                  {registerForm.formState.errors.password && (
                    <p className="text-red-400 text-sm mt-1">{registerForm.formState.errors.password.message}</p>
                  )}
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    console.log("Hesap Oluştur butonuna tıklandı");
                    const formData = registerForm.getValues();
                    console.log("Form verileri:", formData);
                    handleRegister(formData);
                  }}
                  disabled={isLoading}
                  className={`w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-shadow ${
                    isLoading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {isLoading ? 'İşlem yapılıyor...' : 'Hesap Oluştur'}
                </motion.button>
              </form>
            ) : (
              // Giriş Formu
              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-6">
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    {...loginForm.register('email')}
                    placeholder="Email adresiniz"
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                  {loginForm.formState.errors.email && (
                    <p className="text-red-400 text-sm mt-1">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>
                
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...loginForm.register('password')}
                    placeholder="Şifreniz"
                    className="w-full pl-12 pr-12 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                  {loginForm.formState.errors.password && (
                    <p className="text-red-400 text-sm mt-1">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Kullanıcı Tipi</label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => loginForm.setValue('userType', 'admin')}
                      className={`p-2 rounded-lg flex flex-col items-center justify-center transition-all ${
                        loginForm.watch('userType') === 'admin'
                          ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-gray-300'
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                      <span className="text-xs font-medium">Yönetici</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loginForm.setValue('userType', 'waiter')
                        loginForm.setValue('specificRole', 'waiter')
                      }}
                      className={`p-2 rounded-lg flex flex-col items-center justify-center transition-all ${
                        loginForm.watch('userType') === 'waiter'
                          ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-gray-300'
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                      <span className="text-xs font-medium">Garson</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loginForm.setValue('userType', 'cashier')
                        loginForm.setValue('specificRole', 'cashier')
                      }}
                      className={`p-2 rounded-lg flex flex-col items-center justify-center transition-all ${
                        loginForm.watch('userType') === 'cashier'
                          ? 'bg-gradient-to-br from-green-500 to-emerald-500 text-white'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-gray-300'
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="text-xs font-medium">Kasiyer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loginForm.setValue('userType', 'kitchen')
                        loginForm.setValue('specificRole', 'kitchen')
                      }}
                      className={`p-2 rounded-lg flex flex-col items-center justify-center transition-all ${
                        loginForm.watch('userType') === 'kitchen'
                          ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-gray-300'
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      <span className="text-xs font-medium">Mutfak</span>
                    </button>
                  </div>

                  <input type="hidden" {...loginForm.register('specificRole')} />
                </div>
                




                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isLoading}
                  className={`w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-shadow ${
                    isLoading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                </motion.button>
              </form>
            )}

                          <div className="mt-6 text-center space-y-3">
              <button
                onClick={() => setIsRegister(!isRegister)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                {isRegister ? 'Zaten hesabınız var mı?' : 'Yeni hesap oluştur'}
              </button>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  )
}