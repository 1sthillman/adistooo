import { useState, useEffect } from 'react';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { manuallyRequestNotifications } from '../pushNotificationSetup';

type PermissionStatus = 'prompt' | 'granted' | 'denied' | 'prompt-with-rationale' | 'unknown';

export function NotificationPermissionButton() {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('unknown');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Sadece native platformda çalış
    if (!Capacitor.isNativePlatform()) return;

    // Mevcut izin durumunu kontrol et
    async function checkPermissions() {
      try {
        const status = await PushNotifications.checkPermissions();
        setPermissionStatus(status.receive);
      } catch (error) {
        console.error('İzinler kontrol edilirken hata:', error);
        setPermissionStatus('unknown');
      }
    }

    checkPermissions();
  }, []);

  const requestPermission = async () => {
    if (!Capacitor.isNativePlatform()) return;
    
    try {
      setIsLoading(true);
      const success = await manuallyRequestNotifications();
      
      if (success) {
        setPermissionStatus('granted');
      }
    } catch (error) {
      console.error('Bildirim izni isterken hata:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Web platformunda veya izin zaten verilmişse gösterme
  if (!Capacitor.isNativePlatform() || permissionStatus === 'granted') {
    return null;
  }

  return (
    <div className="p-4 bg-blue-50 rounded-lg mb-4 shadow-sm">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm text-blue-700">
            Bildirimler sayesinde yeni siparişler ve önemli güncellemelerden anında haberdar olabilirsiniz.
          </p>
          <div className="mt-3">
            <button
              onClick={requestPermission}
              disabled={isLoading || permissionStatus === 'denied'}
              className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${
                permissionStatus === 'denied'
                  ? 'bg-gray-300 cursor-not-allowed'
                  : isLoading
                  ? 'bg-blue-300 cursor-wait'
                  : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
              }`}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Yükleniyor...
                </>
              ) : permissionStatus === 'denied' ? (
                'Bildirimlere izin verilmedi'
              ) : (
                'Bildirimleri Etkinleştir'
              )}
            </button>
            {permissionStatus === 'denied' && (
              <p className="mt-2 text-xs text-gray-500">
                Bildirimleri etkinleştirmek için cihaz ayarlarınızdan uygulamaya izin vermeniz gerekiyor.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
