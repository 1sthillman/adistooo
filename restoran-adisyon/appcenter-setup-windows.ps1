# ADİSTOW App Center Kurulum Script'i (Windows)
# Bu script App Center CLI'ı kurar ve iOS derleme için gerekli yapılandırmayı yapar

# Node.js'in kurulu olup olmadığını kontrol et
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js kurulu değil. Lütfen Node.js yükleyin: https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# App Center CLI'ı yükle
Write-Host "App Center CLI yükleniyor..." -ForegroundColor Yellow
npm install -g appcenter-cli

# App Center'da oturum aç
Write-Host "App Center'da oturum açın..." -ForegroundColor Yellow
appcenter login

# Git'in kurulu olup olmadığını kontrol et
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git kurulu değil. Lütfen Git yükleyin: https://git-scm.com/downloads" -ForegroundColor Red
    exit 1
}

# Git deposu oluşturma (eğer yoksa)
if (-not (Test-Path ".git")) {
    Write-Host "Git deposu başlatılıyor..." -ForegroundColor Yellow
    git init
    git add .
    git commit -m "App Center iOS derleme için ilk commit"
    
    Write-Host "Lütfen Git remote URL'sini girin (GitHub, Bitbucket, Azure DevOps): " -ForegroundColor Cyan
    $remoteUrl = Read-Host
    
    if ($remoteUrl) {
        git remote add origin $remoteUrl
        git push -u origin main
    } else {
        Write-Host "Remote URL girilmedi. Manuel olarak git remote add origin <URL> komutunu çalıştırmalısınız." -ForegroundColor Yellow
    }
}

# Gerekli dosyaların varlığını kontrol et
$filesToCheck = @(
    "appcenter-post-clone.sh"
)

foreach ($file in $filesToCheck) {
    if (-not (Test-Path $file)) {
        Write-Host "$file dosyası bulunamadı!" -ForegroundColor Red
    } else {
        # Dosya izinlerini ayarla (Windows'ta çalışmayacak ama Mac/Linux'ta gerekli)
        # Bu aşamayı git yapılandırmasıyla yapıyoruz
        git update-index --chmod=+x $file
        Write-Host "$file dosyası bulundu ve çalıştırılabilir olarak işaretlendi." -ForegroundColor Green
    }
}

# App Center Uygulaması Oluşturma
Write-Host "Lütfen App Center'da yeni bir uygulama oluşturun:" -ForegroundColor Cyan
Write-Host "1. https://appcenter.ms adresine gidin ve oturum açın" -ForegroundColor Cyan
Write-Host "2. 'Add new app' seçeneğini tıklayın" -ForegroundColor Cyan
Write-Host "3. Uygulama adını girin: 'ADİSTOW'" -ForegroundColor Cyan
Write-Host "4. OS olarak 'iOS'u seçin" -ForegroundColor Cyan
Write-Host "5. Platform olarak 'React Native'i seçin" -ForegroundColor Cyan
Write-Host "6. 'Add new app' düğmesini tıklayın" -ForegroundColor Cyan
Write-Host "7. 'Build' sekmesini tıklayın ve Git reponuzu bağlayın" -ForegroundColor Cyan
Write-Host "8. Dalınızı seçin ve yapılandırma ayarlarını yapın" -ForegroundColor Cyan
Write-Host "9. 'Save & Build' düğmesini tıklayın" -ForegroundColor Cyan

Write-Host "App Center yapılandırması tamamlandı!" -ForegroundColor Green
Write-Host "App Center web arayüzünden derleme işlemini başlatabilirsiniz." -ForegroundColor Green
Write-Host "Veya aşağıdaki komutu kullanabilirsiniz (App adınızı ve dalınızı değiştirin):" -ForegroundColor Green
Write-Host "appcenter build queue --app {owner-name}/ADİSTOW --branch main" -ForegroundColor Cyan
