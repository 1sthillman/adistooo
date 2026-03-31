#!/bin/bash

# ADİSTOW iOS Derleme Script'i
# Bu script'i Mac ortamında çalıştırın

# Gerekli araçların kontrolü
command -v xcodebuild >/dev/null 2>&1 || { echo "Xcode komut satırı araçları bulunamadı. Lütfen Xcode'u yükleyin."; exit 1; }
command -v pod >/dev/null 2>&1 || { echo "CocoaPods bulunamadı. Yükleniyor..."; sudo gem install cocoapods; }

# Çalışma dizini
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR/App"

# CocoaPods bağımlılıklarını yükleme
echo "CocoaPods bağımlılıklarını yükleme..."
pod install

# Proje bilgileri
PROJECT_NAME="App"
SCHEME_NAME="App"
WORKSPACE_PATH="$PROJECT_NAME.xcworkspace"
BUILD_DIR="build"
ARCHIVE_PATH="$BUILD_DIR/$PROJECT_NAME.xcarchive"
EXPORT_OPTIONS_PATH="../ExportOptions.plist"
IPA_DIR="$BUILD_DIR/ipa"

# Build klasörünü temizleme
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"
mkdir -p "$IPA_DIR"

# Projeyi derlemek ve arşivlemek
echo "Proje derleniyor ve arşivleniyor..."
xcodebuild clean archive \
  -workspace "$WORKSPACE_PATH" \
  -scheme "$SCHEME_NAME" \
  -configuration Release \
  -archivePath "$ARCHIVE_PATH" \
  CODE_SIGN_STYLE=Automatic \
  -allowProvisioningUpdates

# Başarılı arşivleme kontrolü
if [ ! -d "$ARCHIVE_PATH" ]; then
  echo "Arşivleme başarısız oldu!"
  exit 1
fi

echo "Arşiv başarıyla oluşturuldu: $ARCHIVE_PATH"

# IPA'ya dönüştürmek
echo "IPA oluşturuluyor..."
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportOptionsPlist "$EXPORT_OPTIONS_PATH" \
  -exportPath "$IPA_DIR" \
  -allowProvisioningUpdates

# Başarılı IPA dönüşümü kontrolü
if [ ! -f "$IPA_DIR/$PROJECT_NAME.ipa" ]; then
  echo "IPA oluşturulamadı!"
  exit 1
fi

echo "IPA başarıyla oluşturuldu: $IPA_DIR/$PROJECT_NAME.ipa"
echo "İşlem tamamlandı!"
