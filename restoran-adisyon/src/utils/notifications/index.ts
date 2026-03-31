// notifications/index.ts
// Ana bildirim sistemi girişi - yeni merkezi bildirim yöneticisi

// Yeni bildirim sistemi
export * from './notificationManager';

// Eski kod ile uyumluluk için - çakışan export'ları çözüyoruz
import * as backwardCompat from './backwardCompatibility';
export { 
  playNotificationSound,
  showInAppNotification,
  getBildirimBasligi,
  getBildirimIcerigi,
  addNotificationToDatabase,
  notificationSounds
} from './backwardCompatibility';

// Genel dışa aktarım
import { initializeNotificationSystem } from './notificationManager';

export default {
  initialize: initializeNotificationSystem
};