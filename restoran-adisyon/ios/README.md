# ADİSTOW iOS Derleme Rehberi

Bu rehber, ADİSTOW uygulamasının iOS platformu için nasıl derleneceğini açıklar.

## Gereksinimler

- macOS işletim sistemi
- Xcode (en son sürüm önerilir)
- CocoaPods
- Apple Developer hesabı (App Store'da yayınlamak için)

## Derleme Adımları

### 1. Projeyi macOS'a Aktarma

Windows'ta hazırladığınız iOS klasörünü bir Mac bilgisayara aktarın. Bunu yapmanın birkaç yolu vardır:
- Git kullanarak (önerilen)
- USB bellek kullanarak
- Bulut depolama hizmeti kullanarak (Dropbox, Google Drive, vb.)

### 2. Bağımlılıkları Yükleme

Mac'te terminal açın ve iOS klasörüne gidin:

```bash
cd yol/ios/App
pod install
```

### 3. ExportOptions.plist Dosyasını Düzenleme

`ExportOptions.plist` dosyasını açın ve `DEVELOPER_TEAM_ID` değerini Apple Developer hesabınızdaki Team ID ile değiştirin.

### 4. Otomatik Derleme Script'ini Kullanma

Sağlanan build script'ini çalıştırın:

```bash
cd yol/ios
chmod +x build_ios.sh
./build_ios.sh
```

Bu script otomatik olarak:
1. Bağımlılıkları kontrol eder
2. Projeyi derler ve arşivler
3. IPA dosyasını oluşturur

### 5. Alternatif: Xcode ile Manuel Derleme

1. Xcode'u açın ve `ios/App/App.xcworkspace` dosyasını açın
2. Signing & Capabilities ayarlarını yapın:
   - Team seçin
   - Bundle Identifier'ı gerekirse düzenleyin
3. Bir iOS cihaz veya simülatör seçin
4. Product > Build menüsünden derleyin
5. Product > Archive menüsünden arşivleyin
6. Arşiv tamamlandığında, Organizer açılacaktır
7. "Distribute App" seçeneği ile App Store veya Ad Hoc dağıtım yapın

## App Store'a Yükleme

1. App Store Connect'te yeni bir uygulama oluşturun
2. Gerekli metadatayı girin (açıklama, ekran görüntüleri, vb.)
3. Xcode Organizer'dan "Distribute App" > "App Store Connect" seçin
4. Derlemeyi App Store Connect'e yükleyin
5. Derleme işlemede göründüğünde, inceleme için gönderin

## Notlar

- Capacitor'ı güncellerken, `npx cap sync ios` komutu ile iOS projesini güncelleyin
- Web kodunda değişiklik yaptığınızda, `npm run build` ve ardından `npx cap copy ios` komutlarını çalıştırın
- iOS 13 ve üzeri sürümleri desteklenecek şekilde yapılandırılmıştır
- Bildirimler için gerekli izinleri ekledik
- Hata durumunda Xcode'un hata loglarını kontrol edin

## Sorun Giderme

- "Signing certificate not found" hatası: Xcode > Preferences > Accounts'dan sertifikaları yeniden indirin
- "Bundle identifier already exists" hatası: App Store Connect'te farklı bir bundle identifier kullanın
- Pod hataları: `pod repo update` ve sonrasında `pod install --repo-update` komutlarını deneyin
