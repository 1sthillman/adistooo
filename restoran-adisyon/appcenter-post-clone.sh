#!/usr/bin/env bash

# ADİSTOW App Center iOS derleme script'i

# Hata ayıklama
set -e
set -x

# Node.js sürümünü görüntüle
echo "Node.js versiyonu:"
node -v
echo "NPM versiyonu:"
npm -v

# Bağımlılıkları yükleme
echo "NPM bağımlılıkları yükleniyor..."
npm ci

# Web uygulamasını derleme
echo "Web uygulaması derleniyor..."
npm run build

# iOS platform paketini yükleme
echo "Capacitor iOS platform paketi yükleniyor..."
npm install @capacitor/ios@5.7.8 --save-exact

# iOS platformunu senkronize etme
echo "iOS platformu senkronize ediliyor..."
npx cap sync ios

# CocoaPods bağımlılıklarını yükleme
echo "CocoaPods bağımlılıkları yükleniyor..."
cd ios/App && pod install

# iOS Info.plist dosyasını güncelleme
echo "iOS Info.plist dosyası güncelleniyor..."
cd ..
/usr/libexec/PlistBuddy -c "Add :NSCameraUsageDescription string 'Kamera erişimi masaların QR kodlarını okumak için gereklidir'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string 'Mikrofon erişimi kullanılmamaktadır'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSPhotoLibraryAddUsageDescription string 'Fotoğraf kütüphanesine erişim kullanıcı profil resimlerini kaydetmek için gereklidir'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSPhotoLibraryUsageDescription string 'Fotoğraf kütüphanesine erişim kullanıcı profil resimlerini seçmek için gereklidir'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSLocationWhenInUseUsageDescription string 'Konum bilgisi kullanılmamaktadır'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSUserTrackingUsageDescription string 'Bu tanımlayıcı, size özel reklamlar sunmak için kullanılacaktır'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSFaceIDUsageDescription string 'Face ID, uygulama güvenliği için kullanılabilir'" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :UIBackgroundModes array" App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :UIBackgroundModes:0 string 'remote-notification'" App/App/Info.plist

echo "Derleme hazırlığı tamamlandı!"
