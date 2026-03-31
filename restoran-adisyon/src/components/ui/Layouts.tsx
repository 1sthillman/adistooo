import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, LogOut } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

// Ana sayfa yapısı için düzen bileşeni
export const PageLayout = ({
  children,
  title,
  subtitle,
  rightContent,
  className = '',
  showBackButton = false,
  backTo,
}: {
  children: ReactNode
  title: string
  subtitle?: string
  rightContent?: ReactNode
  className?: string
  showBackButton?: boolean
  backTo?: string
}) => {
  const navigate = useNavigate()
  const { logout } = useAuthStore()
  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white pb-32 md:pb-24 ${className}`}>
      {/* Sayfa Başlığı */}
      <header className="sticky top-0 z-10 bg-slate-900/80 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            {showBackButton && (
              <button 
                onClick={() => backTo ? navigate(backTo) : navigate(-1)}
                className="mr-3 p-2 rounded-full bg-slate-800/60 hover:bg-slate-700/60 transition-colors"
                aria-label="Geri dön"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div>
              <h1 className="font-semibold text-xl">{title}</h1>
              {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {rightContent}
            <button
              onClick={async () => {
                await logout()
                navigate('/login')
              }}
              className="p-2 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors"
              aria-label="Çıkış Yap"
              title="Çıkış Yap"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      
      {/* Ana İçerik */}
      <main className="p-4">
        {children}
      </main>
    </div>
  )
}

// Kart bileşeni
export const Card = ({
  children,
  className = '',
  interactive = false,
  onClick,
}: {
  children: ReactNode
  className?: string
  interactive?: boolean
  onClick?: () => void
}) => {
  const baseStyle = `
    bg-slate-800/50 backdrop-blur-sm 
    border border-white/10 rounded-xl 
    overflow-hidden shadow-lg
  `
  
  return interactive ? (
    <motion.div
      className={`${baseStyle} ${className}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
    >
      {children}
    </motion.div>
  ) : (
    <div className={`${baseStyle} ${className}`}>
      {children}
    </div>
  )
}

// Kart başlığı bileşeni
export const CardHeader = ({
  children,
  className = '',
  rightContent,
}: {
  children: ReactNode
  className?: string
  rightContent?: ReactNode
}) => {
  return (
    <div className={`p-4 border-b border-white/10 ${className}`}>
      <div className="flex justify-between items-center">
        <div>{children}</div>
        {rightContent}
      </div>
    </div>
  )
}

// Kart içeriği bileşeni
export const CardContent = ({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) => {
  return <div className={`p-4 ${className}`}>{children}</div>
}

// Kart altlığı bileşeni
export const CardFooter = ({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) => {
  return (
    <div className={`p-4 border-t border-white/10 ${className}`}>
      {children}
    </div>
  )
}

// Bölüm başlığı bileşeni
export const SectionTitle = ({
  children,
  icon,
  className = '',
}: {
  children: ReactNode
  icon?: ReactNode
  className?: string
}) => {
  return (
    <h2 className={`text-xl font-semibold mb-4 flex items-center ${className}`}>
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </h2>
  )
}

// Animasyonlu içerik kutusu
export const AnimatedSection = ({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Durum etiketi bileşeni
export const StatusBadge = ({
  status,
  text,
  className = '',
}: {
  status: 'success' | 'warning' | 'error' | 'info' | 'neutral'
  text: string
  className?: string
}) => {
  const colors = {
    success: 'bg-green-500/20 text-green-400',
    warning: 'bg-orange-500/20 text-orange-400',
    error: 'bg-red-500/20 text-red-400',
    info: 'bg-blue-500/20 text-blue-400',
    neutral: 'bg-slate-500/20 text-slate-400',
  }
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status]} ${className}`}>
      {text}
    </span>
  )
}

// Buton bileşeni
export const Button = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  icon,
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  icon?: ReactNode
  disabled?: boolean
}) => {
  const variants = {
    primary: 'bg-gradient-to-r from-blue-500 to-purple-500 text-white',
    secondary: 'bg-slate-800 border border-white/10 text-white',
    success: 'bg-gradient-to-r from-green-500 to-emerald-600 text-white',
    warning: 'bg-gradient-to-r from-orange-500 to-amber-600 text-white',
    danger: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    ghost: 'bg-transparent hover:bg-white/5 text-white',
  }
  
  const sizes = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  }
  
  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.02 } : {}}
      whileTap={!disabled ? { scale: 0.98 } : {}}
      className={`
        rounded-xl font-medium shadow flex items-center justify-center
        transition-colors ${variants[variant]} ${sizes[size]} 
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
      `}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </motion.button>
  )
}

// İçerik grid bileşeni
export const Grid = ({
  children,
  cols = 1,
  md,
  lg,
  gap = 4,
  className = '',
}: {
  children: ReactNode
  cols?: 1 | 2 | 3 | 4 | 5 | 6
  md?: 1 | 2 | 3 | 4 | 5 | 6
  lg?: 1 | 2 | 3 | 4 | 5 | 6
  gap?: 1 | 2 | 3 | 4 | 5 | 6 | 8
  className?: string
}) => {
  // Özel sütun sınıfları oluştur
  let colClass = `grid-cols-${cols}`;
  if (md) colClass += ` md:grid-cols-${md}`;
  if (lg) colClass += ` lg:grid-cols-${lg}`;
  
  // Varsayılan sınıflar (geriye dönük uyumluluk için)
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-2', // Mobil ekranda da 2 sütun olacak şekilde değiştirildi
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-4', // Mobil ekranda 2 sütun, büyük ekranda 4 sütun
    5: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5',
    6: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6',
  }
  
  const gapClasses = {
    1: 'gap-1',
    2: 'gap-2',
    3: 'gap-3',
    4: 'gap-4',
    5: 'gap-5',
    6: 'gap-6',
    8: 'gap-8',
  }
  
  return (
    <div className={`grid ${md || lg ? colClass : colClasses[cols]} ${gapClasses[gap]} ${className}`}>
      {children}
    </div>
  )
}

// Tab grup bileşeni
export const TabGroup = ({
  tabs,
  activeTab,
  onChange,
  className = '',
}: {
  tabs: { id: string; label: string }[]
  activeTab: string
  onChange: (id: string) => void
  className?: string
}) => {
  return (
    <div className={`bg-slate-800/50 backdrop-blur-sm rounded-xl p-1 flex overflow-x-auto no-scrollbar ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
            activeTab === tab.id
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

// Stat Kart Bileşeni
export const StatCard = ({
  label,
  value,
  icon,
  iconColor = 'bg-blue-500',
  subtext,
  onClick,
  id,
}: {
  label: string
  value: string | number
  icon: ReactNode
  iconColor?: string
  subtext?: string
  onClick?: () => void
  id?: string
}) => {
  return (
    <Card interactive={!!onClick} onClick={onClick}>
      <CardContent>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-400">{label}</p>
            <p className="text-2xl font-semibold mt-1">{value}</p>
            {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
          </div>
          <div className={`h-10 w-10 rounded-xl ${iconColor} flex items-center justify-center`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
