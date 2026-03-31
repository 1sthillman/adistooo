# ADİSTOW iOS Derleme Script (Windows için)
# Bu script Docker kullanarak Windows'ta iOS derlemesi yapmanızı sağlar

# Docker'ın yüklü olduğunu kontrol et
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker kurulu değil. Lütfen Docker Desktop yükleyin: https://www.docker.com/products/docker-desktop/" -ForegroundColor Red
    exit 1
}

# Docker'ın çalıştığını kontrol et
try {
    docker info > $null 2>&1
}
catch {
    Write-Host "Docker çalışmıyor. Lütfen Docker Desktop'ı başlatın." -ForegroundColor Red
    exit 1
}

# NPM bağımlılıklarını yüklediğinizden emin olun
Write-Host "NPM bağımlılıkları kontrol ediliyor..." -ForegroundColor Yellow
if (-not (Test-Path "node_modules")) {
    Write-Host "NPM bağımlılıkları yükleniyor..." -ForegroundColor Yellow
    npm install
}

# Web uygulamasını derle
Write-Host "Web uygulaması derleniyor..." -ForegroundColor Yellow
npm run build

# iOS platformu var mı kontrol et
if (-not (Test-Path "ios")) {
    Write-Host "iOS platformu ekleniyor..." -ForegroundColor Yellow
    npm install @capacitor/ios@5.7.8 --save-exact
    npx cap add ios
}
else {
    Write-Host "iOS platformu senkronize ediliyor..." -ForegroundColor Yellow
    npx cap sync ios
}

# Docker görüntüsünü oluştur
Write-Host "Docker görüntüsü oluşturuluyor... (Bu işlem biraz zaman alabilir)" -ForegroundColor Yellow
docker build -t adistow-ios-builder -f Dockerfile.ios .

# Çıktı klasörünü oluştur
if (-not (Test-Path "ios-builds")) {
    New-Item -ItemType Directory -Path "ios-builds"
}

# Docker konteynerini çalıştır ve derlemeyi başlat
Write-Host "iOS derleme işlemi başlatılıyor..." -ForegroundColor Green
docker run --name adistow-ios-build -v ${PWD}/ios-builds:/ios-builder/builds adistow-ios-builder

# Derleme sonrası temizlik
docker rm adistow-ios-build

# Sonuçları kontrol et
if (Test-Path "ios-builds/ADiSTOW.ipa") {
    Write-Host "Derleme başarılı! IPA dosyası: ios-builds/ADiSTOW.ipa" -ForegroundColor Green
}
else {
    Write-Host "Derleme sırasında bir hata oluştu." -ForegroundColor Red
}

Write-Host "İşlem tamamlandı." -ForegroundColor Cyan
