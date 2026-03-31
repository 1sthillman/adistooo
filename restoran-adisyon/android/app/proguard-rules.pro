# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Debug bilgilerini tutuyoruz
-keepattributes SourceFile,LineNumberTable,Exceptions,InnerClasses,Signature

# Capacitor için gerekli kurallar - hepsini tutmak gerekiyor
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class com.adistow.app.** { *; }

# Bildirimler ile ilgili kütüphaneleri koru
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class * extends com.capacitorjs.plugins.** { *; }

# WebView JS arayüzü için gerekli kurallar
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Serileştirme/deserileştirme için gerekli
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    !static !transient <fields>;
    !private <fields>;
    !private <methods>;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# Firebase/Notifications sınıfları
-keep class com.google.firebase.** { *; }
-keep class androidx.core.app.NotificationManagerCompat { *; }
-keep class androidx.core.app.NotificationCompat { *; }
-keep class androidx.core.content.** { *; }