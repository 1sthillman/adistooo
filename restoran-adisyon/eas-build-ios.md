# Windows Üzerinden iOS Derleme Rehberi (EAS Build)

Bu rehber, Windows bilgisayarınızdan Expo Application Services (EAS) kullanarak iOS uygulaması derlemeyi açıklar.

## 1. Gerekli Araçları Yükleme

```bash
# EAS CLI'ı yükleyin
npm install -g eas-cli

# Expo hesabında oturum açın
eas login
```

## 2. EAS Yapılandırması

Proje kök dizininde `eas.json` dosyası oluşturun:

```json
{
  "cli": {
    "version": ">= 3.15.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "resourceClass": "m-medium"
      }
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "resourceClass": "m-medium"
      }
    },
    "production": {
      "ios": {
        "resourceClass": "m-medium"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

## 3. Capacitor Projesini EAS ile Derlemek için Yapılandırma

1. `app.json` dosyası oluşturun:

```json
{
  "expo": {
    "name": "ADİSTOW",
    "slug": "adistow",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./resources/icon.png",
    "splash": {
      "image": "./resources/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#1a1a2e"
    },
    "updates": {
      "fallbackToCacheTimeout": 0
    },
    "assetBundlePatterns": [
      "**/*"
    ],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.adistow.app"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./resources/icon.png",
        "backgroundColor": "#1a1a2e"
      },
      "package": "com.adistow.app"
    },
    "web": {
      "favicon": "./public/logo.png"
    },
    "extra": {
      "eas": {
        "projectId": "create-with-eas-init"
      }
    }
  }
}
```

2. Projenizi EAS ile ilişkilendirin:

```bash
eas init
```

## 4. Yapı Hazırlama

Yapıyı başlatmadan önce:

```bash
# Web uygulamasını derleyin
npm run build

# iOS varlıklarını senkronize edin
npx cap sync ios
```

## 5. iOS Yapısını Başlatma

```bash
# Geliştirme yapısı (simulator için)
eas build --platform ios --profile development

# İç dağıtım için (TestFlight)
eas build --platform ios --profile preview

# Üretim/App Store için
eas build --platform ios --profile production
```

## 6. Yapı Durumunu İzleme

Derleme işlemi EAS bulut sunucularında gerçekleştirilecek ve derleme durumu komut satırında gösterilecektir. Ayrıca derleme durumunu [Expo web sitesinde](https://expo.dev) hesabınızda da izleyebilirsiniz.

## 7. Derlenen Uygulamayı İndirme

Derleme tamamlandığında, EAS CLI otomatik olarak derlenen .ipa dosyasını indirmeniz için bir bağlantı sağlayacaktır. Bu bağlantıyı kullanarak uygulamayı indirebilirsiniz.

## Sorun Giderme

- **Apple Hesabı Sorunları**: EAS'nin Apple geliştirici hesabınıza erişebilmesi için doğrulama gerekebilir. İstendiğinde Apple kimlik bilgilerinizi girin.
- **Derleme Hataları**: Hata durumunda, EAS hata günlüklerini incelemek için `eas build:view` komutunu kullanabilirsiniz.
- **Sertifika Sorunları**: Otomatik sertifika yönetimi yerine manuel sertifika yönetimi tercih edebilirsiniz: `eas build --platform ios --profile production --non-interactive --no-wait --auto-credentials-sync=false`
