import React, { useEffect } from "react";
import { motion } from "framer-motion";

export function SplashAnimation({ onComplete }: { onComplete: () => void }) {
  // Animasyon tamamlandığında çağrılacak
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3000); // 3 saniye sonra tamamlandı olarak işaretle
    
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950">
      <div className="absolute inset-0 z-0">
        {/* Arka plan animasyonlu gradyanlar */}
        <motion.div 
          className="absolute inset-0 opacity-20"
          animate={{ 
            background: [
              "radial-gradient(circle at 30% 30%, rgba(79, 70, 229, 0.5) 0%, transparent 70%)",
              "radial-gradient(circle at 70% 70%, rgba(79, 70, 229, 0.5) 0%, transparent 70%)",
              "radial-gradient(circle at 30% 30%, rgba(79, 70, 229, 0.5) 0%, transparent 70%)"
            ]
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute inset-0 opacity-30"
          animate={{ 
            background: [
              "radial-gradient(circle at 70% 40%, rgba(168, 85, 247, 0.5) 0%, transparent 60%)",
              "radial-gradient(circle at 30% 60%, rgba(168, 85, 247, 0.5) 0%, transparent 60%)",
              "radial-gradient(circle at 70% 40%, rgba(168, 85, 247, 0.5) 0%, transparent 60%)"
            ]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        />
        
        {/* Parlayan çizgiler */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div 
            className="absolute h-[2px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent"
            style={{ width: '100%', top: '40%', left: 0 }}
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: '100%', opacity: [0, 1, 0] }}
            transition={{ duration: 2, ease: "easeInOut", delay: 0.5, repeat: 2, repeatDelay: 0.5 }}
          />
          <motion.div 
            className="absolute h-[2px] bg-gradient-to-r from-transparent via-purple-500 to-transparent"
            style={{ width: '100%', top: '60%', left: 0 }}
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: '-100%', opacity: [0, 1, 0] }}
            transition={{ duration: 2, ease: "easeInOut", delay: 1, repeat: 2, repeatDelay: 0.5 }}
          />
        </div>
        
        {/* Ekstra parlayan efektler */}
        <motion.div 
          className="absolute w-full h-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.1, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          style={{
            background: "radial-gradient(circle at center, rgba(99, 102, 241, 0.8) 0%, transparent 50%)"
          }}
        />
      </div>
      
      <div className="relative z-10 flex flex-col items-center">
        {/* Yazı animasyonu - ortada ve daha büyük */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 1, type: "spring", stiffness: 100 }}
          className="relative"
        >
          {/* Yazı arkasında parlayan halo efekti */}
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 blur-2xl opacity-30"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            style={{ width: '100%', height: '100%', transform: 'translate(-50%, -50%)' }}
          />
          
          <motion.h1
            className="text-7xl font-bold tracking-wider"
            style={{
              background: "linear-gradient(to right, #4f46e5, #a855f7, #3b82f6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundSize: "200% auto"
            }}
            animate={{ 
              backgroundPosition: ["0% center", "200% center"],
              textShadow: [
                "0 0 10px rgba(79, 70, 229, 0.5)",
                "0 0 20px rgba(79, 70, 229, 0.7)",
                "0 0 10px rgba(79, 70, 229, 0.5)"
              ]
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            ADİSTOW
          </motion.h1>
          
          {/* Alt çizgi animasyonu */}
          <motion.div
            className="h-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 rounded-full mt-2"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ delay: 0.8, duration: 1.2, ease: "easeOut" }}
          />
        </motion.div>
      </div>
    </div>
  );
}

// LampContainer bileşeni artık kullanılmıyor, tamamen yeni tasarım uygulandı
