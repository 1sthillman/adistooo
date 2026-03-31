import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function ReportsSection() {
  const navigate = useNavigate();
  
  // Yeni Raporlar sayfasına yönlendir
  useEffect(() => {
    // Bu eski bileşen artık kullanılmıyor
    // Bunun yerine /pages/ReportsSection.tsx kullanılıyor
    // Ancak geriye dönük uyumluluk için bu bileşeni tutuyoruz
    
    // Admin paneli içerisinde raporlar sekmesi aktif olduğunda
    // doğrudan yeni ReportsSection bileşenini kullanılıyor
  }, [navigate]);

  return null;
}