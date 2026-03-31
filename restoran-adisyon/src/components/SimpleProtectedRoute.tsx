import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { checkSession } from '../lib/authHelper'
import { useAuthStore } from '../stores/authStore'
import { SubscriptionExpired } from './SubscriptionExpired'

interface SimpleProtectedRouteProps {
  children: ReactNode
  requiredRole?: string | string[]
  checkSubscription?: boolean
}

export const SimpleProtectedRoute = ({ children, requiredRole, checkSubscription = true }: SimpleProtectedRouteProps) => {
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [hasRequiredRole, setHasRequiredRole] = useState(false)
  const [showSubscriptionWarning, setShowSubscriptionWarning] = useState(false)
  
  // Abonelik durumu kontrolü
  const { isSubscriptionValid } = useAuthStore()
  
  useEffect(() => {
    const verifyAuth = async () => {
      try {
        console.log('🔒 Oturum kontrolü yapılıyor...')
        const session = await checkSession()
        
        if (!session.isAuthenticated) {
          console.log('❌ Oturum bulunamadı')
          setIsAuthenticated(false)
          setHasRequiredRole(false)
          setIsLoading(false)
          return
        }
        
        console.log('✅ Oturum bulundu:', session.user)
        setIsAuthenticated(true)
        
        // Rol kontrolü
        if (requiredRole) {
          const userRole = session.user?.role
          
          // requiredRole bir dizi olabilir
          const requiredRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
          
          if (userRole && requiredRoles.includes(userRole)) {
            console.log(`✅ Kullanıcı gereken role sahip: ${userRole}`)
            setHasRequiredRole(true)
          } else {
            console.log(`❌ Kullanıcı gereken role sahip değil. Kullanıcı rolü: ${userRole}, Gereken rol: ${requiredRoles.join(', ')}`)
            setHasRequiredRole(false)
          }
        } else {
          // Rol kontrolü yoksa, her zaman true
          setHasRequiredRole(true)
        }
        
        // Abonelik durumunu kontrol et
        if (checkSubscription && !isSubscriptionValid()) {
          console.log('⚠️ Abonelik süresi dolmuş!')
          setShowSubscriptionWarning(true)
        } else {
          setShowSubscriptionWarning(false)
        }
        
        setIsLoading(false)
      } catch (err) {
        console.error('❌ Oturum kontrolü sırasında hata:', err)
        setIsAuthenticated(false)
        setHasRequiredRole(false)
        setShowSubscriptionWarning(false)
        setIsLoading(false)
      }
    }
    
    verifyAuth()
  }, [requiredRole])
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin w-12 h-12 border-t-2 border-b-2 border-purple-500 rounded-full mx-auto mb-4"></div>
          <p>Yükleniyor...</p>
        </div>
      </div>
    )
  }
  
  if (!isAuthenticated) {
    console.log('🔀 Giriş sayfasına yönlendiriliyor...')
    return <Navigate to="/login" replace />
  }
  
  if (!hasRequiredRole) {
    console.log('🔀 Yetki hatası, dashboard\'a yönlendiriliyor...')
    return <Navigate to="/dashboard" replace />
  }
  
  // Abonelik süresi dolmuşsa uyarı göster
  if (showSubscriptionWarning) {
    console.log('🔀 Abonelik süresi dolmuş, uyarı gösteriliyor...')
    return <SubscriptionExpired />
  }
  
  return <>{children}</>
}

export default SimpleProtectedRoute