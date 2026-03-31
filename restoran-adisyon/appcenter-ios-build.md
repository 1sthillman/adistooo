# App Center ile Windows'tan iOS Derleme

Microsoft App Center, Windows üzerinden doğrudan iOS derlemesi yapabileceğiniz bir servistir. Bu rehber, App Center'ı kullanarak iOS uygulamanızı nasıl derleyebileceğinizi açıklar.

## 1. App Center Hesabı Oluşturma

1. [App Center'a kaydolun](https://appcenter.ms/signup)
2. Oturum açın ve yeni bir uygulama oluşturun
3. Platform olarak iOS'u seçin

## 2. Projeyi Git Deposuna Yükleme

App Center, Git reposundan doğrudan derleme yapabilir:

```bash
# Git reposu oluşturun (eğer yoksa)
git init
git add .
git commit -m "iOS derleme için ilk commit"

# GitHub, Bitbucket veya Azure DevOps'a yükleyin
git remote add origin <REPO_URL>
git push -u origin main
```

## 3. App Center CLI Kurulumu

```bash
npm install -g appcenter-cli
appcenter login
```

## 4. Derleme Yapılandırması

App Center'da uygulamanızı seçip "Build" sekmesine gidin:

1. Git reponuzu bağlayın
2. Dalı seçin (örn. main)
3. "Configure build" seçeneğini tıklayın
4. Aşağıdaki ayarları yapılandırın:
   - Xcode sürümü: Son kararlı sürüm
   - Xcode projesi: ios/App/App.xcworkspace
   - Xcode şeması: App
   - Dağıtım tipi: Ad Hoc veya App Store
   - Apple geliştirici hesabınızı bağlayın
   - (İsteğe bağlı) Derleme öncesi komutları ekleyin:

```bash
npm ci
npm run build
npx cap sync ios
cd ios/App && pod install
```

## 5. Özel Derleme Yapılandırması

`appcenter-post-clone.sh` dosyasını oluşturun:

```bash
#!/usr/bin/env bash

# Node.js ve npm güncelleme
npm install -g n
n lts

# Bağımlılıkları yükleme
npm ci

# Web uygulamasını derleme
npm run build

# iOS bağımlılıklarını yükleme
npm install @capacitor/ios@5.7.8 --save-exact

# iOS platformunu senkronize etme
npx cap sync ios

# CocoaPods bağımlılıklarını yükleme
cd ios/App && pod install
```

Bu dosyayı proje kök dizinine ekleyin ve çalıştırılabilir yapın:

```bash
chmod +x appcenter-post-clone.sh
```

## 6. Derlemeyi Başlatma

App Center web arayüzünden:

1. "Build" sekmesine gidin
2. "Build now" düğmesine tıklayın

Komut satırından:

```bash
appcenter build queue --app <OWNER_NAME>/<APP_NAME> --branch main
```

## 7. Derlenen Uygulamayı İndirme

Derleme tamamlandığında, App Center web arayüzünden veya e-posta ile gönderilen bağlantıdan .ipa dosyasını indirebilirsiniz.

## 8. Otomatik Derleme

Her git push'undan sonra otomatik derleme için:

1. App Center web arayüzünde "Build" ayarlarından "Build this branch on every push" seçeneğini etkinleştirin
2. (İsteğe bağlı) PR dağıtımlarını etkinleştirin

## Sorun Giderme

- **Sertifika Hataları**: App Center'da "Code Signing" ayarlarından .p12 sertifikası ve sağlama profilini yükleyin
- **Derleme Hataları**: Derleme günlüklerini kontrol edin ve "Environment Variables" bölümünden gerekli ortam değişkenlerini ekleyin
- **Pod Hataları**: Derleme öncesi komutları güncelleyin ve `pod repo update` ekleyin
