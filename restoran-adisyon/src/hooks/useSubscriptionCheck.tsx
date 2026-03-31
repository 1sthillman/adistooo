import { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { supabase } from '../lib/supabase';

interface SubscriptionCheckResult {
  isExpired: boolean;
  daysLeft: number;
  isLoading: boolean;
}

export const useSubscriptionCheck = (): SubscriptionCheckResult => {
  const [isExpired, setIsExpired] = useState(false);
  const [daysLeft, setDaysLeft] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const { restaurant } = useAuthStore();

  // Abonelik durumunu kontrol et - yerel verilere göre
  const checkLocalSubscription = () => {
    if (!restaurant) {
      setIsLoading(false);
      setIsExpired(true);
      return;
    }
    
    // Aktif abonelik kontrolü
    if (restaurant.subscription_status === 'active') {
      // Abonelik bitiş tarihi kontrolü
      if (restaurant.subscription_end) {
        const endDate = new Date(restaurant.subscription_end);
        const now = new Date();
        
        if (endDate > now) {
          // Abonelik aktif
          const diffTime = endDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          setDaysLeft(diffDays);
          setIsExpired(false);
        } else {
          // Abonelik süresi dolmuş
          setDaysLeft(0);
          setIsExpired(true);
        }
      } else {
        // Bitiş tarihi yoksa aktif kabul et
        setDaysLeft(999); // Çok uzun bir süre
        setIsExpired(false);
      }
    } 
    // Deneme süresi kontrolü
    else if (restaurant.subscription_status === 'trial') {
      if (restaurant.trial_end_date) {
        const trialEndDate = new Date(restaurant.trial_end_date);
        const now = new Date();
        
        if (trialEndDate > now) {
          // Deneme süresi devam ediyor
          const diffTime = trialEndDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          setDaysLeft(diffDays);
          setIsExpired(false);
        } else {
          // Deneme süresi dolmuş
          setDaysLeft(0);
          setIsExpired(true);
        }
      } else {
        // Deneme süresi bitiş tarihi yoksa varsayılan olarak 7 gün
        const createdAt = new Date(restaurant.created_at);
        const trialEndDate = new Date(createdAt);
        trialEndDate.setDate(trialEndDate.getDate() + 7);
        
        const now = new Date();
        
        if (trialEndDate > now) {
          const diffTime = trialEndDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          setDaysLeft(diffDays);
          setIsExpired(false);
        } else {
          setDaysLeft(0);
          setIsExpired(true);
        }
      }
    } 
    // Diğer durumlar (cancelled, suspended, vb.)
    else {
      setDaysLeft(0);
      setIsExpired(true);
    }
    
    setIsLoading(false);
  };

  // Abonelik durumunu veritabanından gerçek zamanlı kontrol et
  const checkRealtimeSubscription = async () => {
    if (!restaurant?.id) {
      setIsLoading(false);
      setIsExpired(true);
      return;
    }
    
    try {
      // Veritabanından güncel restoran bilgisini al
      const { data, error } = await supabase
        .from('restaurants')
        .select('subscription_status, trial_end_date, subscription_end')
        .eq('id', restaurant.id)
        .single();
      
      if (error) {
        console.error('Abonelik durumu kontrol edilirken hata:', error);
        return;
      }
      
      if (!data) return;
      
      // Aktif abonelik kontrolü
      if (data.subscription_status === 'active') {
        if (data.subscription_end) {
          const endDate = new Date(data.subscription_end);
          const now = new Date();
          
          if (endDate > now) {
            setDaysLeft(Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
            setIsExpired(false);
          } else {
            setDaysLeft(0);
            setIsExpired(true);
          }
        } else {
          setDaysLeft(999);
          setIsExpired(false);
        }
      } 
      // Deneme süresi kontrolü
      else if (data.subscription_status === 'trial') {
        if (data.trial_end_date) {
          const trialEndDate = new Date(data.trial_end_date);
          const now = new Date();
          
          if (trialEndDate > now) {
            setDaysLeft(Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
            setIsExpired(false);
          } else {
            setDaysLeft(0);
            setIsExpired(true);
          }
        }
      } 
      // Diğer durumlar
      else {
        setDaysLeft(0);
        setIsExpired(true);
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Abonelik kontrolü sırasında hata:', error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // İlk yükleme - yerel verilere göre kontrol et
    checkLocalSubscription();
    
    // Veritabanından gerçek zamanlı kontrol et
    checkRealtimeSubscription();
    
    // 30 saniyede bir gerçek zamanlı kontrol et
    const interval = setInterval(checkRealtimeSubscription, 30000);
    
    return () => {
      clearInterval(interval);
    };
  }, [restaurant]);

  return { isExpired, daysLeft, isLoading };
};






