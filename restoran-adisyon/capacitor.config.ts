import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.adistow.app',
  appName: 'ADİSTOW',
  webDir: 'dist',
  bundledWebRuntime: false,
  // Uygulama ayarları
  loggingBehavior: 'none', // Loglama davranışını kapat - performans artışı
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#1a1a2e",
      showSpinner: true,
      androidSpinnerStyle: "large",
      spinnerColor: "#ffffff",
      splashImmersive: true // Tam ekran splash için
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"]
    },
    // Yeni eklenen optimizasyonlar
    CapacitorHttp: {
      enabled: true // Native HTTP kullan (daha hızlı)
    },
    Device: {
      overrideUserAgent: false // User agent override etme
    }
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false, // Üretim için debug kapalı
    allowAudioPlaybackInBackground: true,
    useLegacyBridge: false, // Modern köprü kullan
    initialFocus: false, // İnitial focus performans için önemli
    backgroundColor: "#1a1a2e",
    hideLogs: true, // Logları gizle
    hardwareAcceleration: true, // Donanım hızlandırmayı etkinleştir (ÖNEMLİ)
    minifyWebpackOutput: true, // Webpack çıktısını minimize et
    allowBackForwardNavigationGestures: false, // Gereksiz gesture'ları kapat
    appendUserAgent: "AdistoOptimized", // User agent optimize et
    buildOptions: {
      minifyJs: true,
      minifyHtml: true,
      minifyCss: true,
      // Ek optimizasyonlar
      jsbundle: {
        optimization: "full", // Tam optimizasyon
        inlineThreshold: 10240 // 10KB üstü inline etme
      },
      webpackConfig: {
        optimization: {
          minimize: true,
          splitChunks: {
            chunks: 'all'
          }
        }
      }
    },
    // WebView performans ayarları
    webViewSettings: {
      mediaPlaybackRequiresUserGesture: false, // Kullanıcı etkileşimi gerektirme
      allowContentAccess: true, // İçerik erişimine izin ver
      setDomStorageEnabled: true, // DOM storage etkinleştir
      setLoadWithOverviewMode: true, // Sayfa ölçeklendirme modu
      setUseWideViewPort: true, // Geniş görüntüleme portu
      setTextZoom: 100, // Metin zoom sıfırla
      setGeolocationEnabled: false, // Gereksizse konum izinlerini kapat
      setJavaScriptEnabled: true, // JavaScript etkinleştir
      setBuiltInZoomControls: false, // Dahili zoom kontrollerini kapat
      setSupportZoom: true, // Zoom desteğini aç
      setDisplayZoomControls: false, // Zoom kontrollerini gösterme
      setAllowFileAccess: true, // Dosya erişimine izin ver
      setAllowContentAccess: true, // İçerik erişimine izin ver
      setDatabaseEnabled: true, // Veritabanı desteğini etkinleştir
      setMixedContentMode: 0, // Karışık içeriğe izin ver (0: her zaman izin ver)
      setUserAgentString: "Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/97.0.0.0 Mobile Safari/537.36 Adisto/1.0", // Özel user agent
      setLayoutAlgorithm: "TEXT_AUTOSIZING", // Otomatik boyutlandırma algoritması
      setMediaPlaybackRequiresUserGesture: false, // Medya oynatma için kullanıcı etkileşimi gerektirme
      setScrollBarStyle: 33554432, // SCROLLBARS_OUTSIDE_OVERLAY
      setVerticalScrollbarPosition: 1, // DEFAULT_POSITION
      setVerticalScrollbarThumbColor: "#999999", // Kaydırma çubuğu rengi
      setHorizontalScrollbarThumbColor: "#999999", // Yatay kaydırma çubuğu rengi
      setScrollbarFadingEnabled: true, // Kaydırma çubuğu solma efekti
      setScrollbarDefaultDelayBeforeFade: 300, // Solma gecikmesi (ms)
      setOverScrollMode: 1 // OVER_SCROLL_IF_CONTENT_SCROLLS
    }
  },
  server: {
    androidScheme: "https",
    cleartext: true,
    allowNavigation: ["*"],
    // Ağ optimizasyonları
    iosScheme: "https",
    hostname: "localhost"
  },
  ios: {
    contentInset: "always",
    allowsLinkPreview: false,
    backgroundColor: "#1a1a2e",
    scrollEnabled: true,
    limitsNavigationsToAppBoundDomains: true,
    handleApplicationNotifications: true,
    minVersion: "13.0"
  },
  // Ek performans ve PWA ayarları
  cordova: {
    preferences: {
      BackgroundColor: "#1a1a2e",
      StatusBarOverlaysWebView: "true",
      SplashMaintainAspectRatio: "true",
      FadeSplashScreen: "true",
      AutoHideSplashScreen: "true",
      SplashScreenDelay: "2000",
      LoadUrlTimeoutValue: "20000", // Timeout değerini artır
      ShowTitle: "false"
    }
  }
};

export default config;
