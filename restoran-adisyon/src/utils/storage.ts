import { Preferences } from '@capacitor/preferences'
import { Capacitor } from '@capacitor/core'

/**
 * Mobil ve web depolama işlemleri için yardımcı sınıf
 * Capacitor Preferences API ve localStorage arasında geçiş yapar
 */
export class StorageManager {
  /**
   * Değer kaydetme
   * @param key Anahtar
   * @param value Değer
   */
  static async set(key: string, value: string): Promise<void> {
    try {
      if (Capacitor.isNativePlatform()) {
        await Preferences.set({
          key,
          value
        })
      } else {
        localStorage.setItem(key, value)
        try {
          sessionStorage.setItem(key, value)
        } catch (e) {
          // Sessionstorage hatası olsa bile devam et
        }
      }
    } catch (e) {
      console.error(`StorageManager.set error for key ${key}:`, e)
    }
  }

  /**
   * Değer okuma
   * @param key Anahtar
   * @returns Değer veya null
   */
  static async get(key: string): Promise<string | null> {
    try {
      if (Capacitor.isNativePlatform()) {
        const { value } = await Preferences.get({ key })
        return value
      } else {
        return localStorage.getItem(key) || sessionStorage.getItem(key)
      }
    } catch (e) {
      console.error(`StorageManager.get error for key ${key}:`, e)
      return null
    }
  }

  /**
   * Değer silme
   * @param key Anahtar
   */
  static async remove(key: string): Promise<void> {
    try {
      if (Capacitor.isNativePlatform()) {
        await Preferences.remove({ key })
      } else {
        localStorage.removeItem(key)
        try {
          sessionStorage.removeItem(key)
        } catch (e) {
          // Sessionstorage hatası olsa bile devam et
        }
      }
    } catch (e) {
      console.error(`StorageManager.remove error for key ${key}:`, e)
    }
  }

  /**
   * Tüm değerleri silme
   */
  static async clear(): Promise<void> {
    try {
      if (Capacitor.isNativePlatform()) {
        await Preferences.clear()
      } else {
        localStorage.clear()
        try {
          sessionStorage.clear()
        } catch (e) {
          // Sessionstorage hatası olsa bile devam et
        }
      }
    } catch (e) {
      console.error('StorageManager.clear error:', e)
    }
  }

  /**
   * Nesne değerini JSON olarak kaydetme
   * @param key Anahtar
   * @param value Nesne
   */
  static async setObject(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value)
      await this.set(key, jsonValue)
    } catch (e) {
      console.error(`StorageManager.setObject error for key ${key}:`, e)
    }
  }

  /**
   * JSON değerini nesne olarak okuma
   * @param key Anahtar
   * @returns Nesne veya null
   */
  static async getObject<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await this.get(key)
      if (jsonValue) {
        return JSON.parse(jsonValue) as T
      }
      return null
    } catch (e) {
      console.error(`StorageManager.getObject error for key ${key}:`, e)
      return null
    }
  }

  /**
   * Bir anahtarın mevcut olup olmadığını kontrol etme
   * @param key Anahtar
   * @returns Varsa true
   */
  static async has(key: string): Promise<boolean> {
    const value = await this.get(key)
    return value !== null
  }
}
