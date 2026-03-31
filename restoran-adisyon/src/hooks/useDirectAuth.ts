import { useState, useEffect } from 'react'
import { StorageManager } from '../utils/storage'

export interface User {
  id: string
  email: string
  role: string
  restaurant_id: string
  full_name?: string
}

export interface Restaurant {
  id: string
  name: string
  subscription_status?: string
  subscription_package?: string
  subscription_end?: string
}

// Doğrudan localStorage üzerinden kimlik doğrulama için basit bir hook
export const useDirectAuth = () => {
  const [user, setUser] = useState<User | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  
  // Kullanıcı bilgilerini alma
  const loadAuthState = async () => {
    try {
      const userStr = await StorageManager.get('user');
      const restaurantStr = await StorageManager.get('restaurant');
      const authStr = await StorageManager.get('auth');
      
      if (userStr && restaurantStr && authStr === 'true') {
        const userData = JSON.parse(userStr);
        const restaurantData = JSON.parse(restaurantStr);
        
        setUser(userData);
        setRestaurant(restaurantData);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setRestaurant(null);
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.error('Auth verisi yüklenirken hata:', err);
      setUser(null);
      setRestaurant(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }
  
  // Çıkış yapma
  const logout = async () => {
    await StorageManager.remove('user');
    await StorageManager.remove('restaurant');
    await StorageManager.remove('auth');
    
    setUser(null);
    setRestaurant(null);
    setIsAuthenticated(false);
    
    // Login sayfasına yönlendir
    window.location.href = '/login';
  }
  
  // Sayfa yüklendiğinde oturum durumunu kontrol et
  useEffect(() => {
    const init = async () => {
      await loadAuthState();
    };
    init();
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  
  return {
    user,
    restaurant,
    isAuthenticated,
    isLoading,
    logout,
    loadAuthState
  }
}








