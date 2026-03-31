/**
 * Capacitor plugin çağrılarını güvenli bir şekilde çalıştırmak için yardımcı fonksiyon.
 * Bu fonksiyon, Capacitor hatalarını yakalar ve uygulamanın çökmesini engeller.
 */

import { Capacitor } from '@capacitor/core';

/**
 * Capacitor plugin fonksiyonlarını güvenli bir şekilde çalıştırır.
 * Hata oluştuğunda uygulamanın çökmesi yerine null döndürür.
 * 
 * @param fn Çalıştırılacak asenkron fonksiyon
 * @param fallback Hata durumunda döndürülecek değer (varsayılan: null)
 * @returns Fonksiyonun sonucu veya hata durumunda fallback değeri
 */
export async function safeCapacitorCall<T>(
  fn: () => Promise<T>,
  fallback: T | null = null
): Promise<T | null> {
  // Eğer native platform değilse direkt fallback değerini döndür
  if (!Capacitor.isNativePlatform()) {
    return fallback;
  }

  try {
    // Asenkron fonksiyonu çalıştır ve sonucunu döndür
    return await fn();
  } catch (error) {
    // Hatayı konsola yazdır ama uygulamanın çökmesini engelle
    console.error('Capacitor çağrısında hata:', error);
    return fallback;
  }
}

/**
 * Belirli bir fonksiyon için safe wrapper oluşturur.
 * Bu, tekrar tekrar safeCapacitorCall kullanmak yerine bir kere wrapper oluşturup kullanmayı sağlar.
 * 
 * @param fn Güvenli hale getirilecek fonksiyon
 * @returns Güvenli hale getirilmiş fonksiyon
 */
export function createSafeCapacitorRunner<T extends (...args: any[]) => Promise<any>>(
  fn: T
): (...args: Parameters<T>) => Promise<ReturnType<T> | null> {
  return async (...args: Parameters<T>): Promise<ReturnType<T> | null> => {
    return safeCapacitorCall(() => fn(...args));
  };
}

/**
 * Capacitor plugin fonksiyonlarını güvenli bir şekilde çalıştırır.
 * Hata oluştuğunda uygulamanın çökmesi yerine belirlenen fallback değerini döndürür.
 * 
 * @param fn Çalıştırılacak asenkron fonksiyon
 * @param fallback Hata durumunda döndürülecek değer
 * @returns Fonksiyonun sonucu veya hata durumunda fallback değeri
 */
export async function safeCapacitorCallWithFallback<T>(
  fn: () => Promise<T>, 
  fallback: T
): Promise<T> {
  try {
    if (!Capacitor.isNativePlatform()) {
      return fallback;
    }
    
    return await fn();
  } catch (error) {
    console.error('Capacitor çağrısında hata (fallback değeri kullanıldı):', error);
    return fallback;
  }
}





