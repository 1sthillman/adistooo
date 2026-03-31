import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  LayoutDashboard, 
  Users, 
  ShoppingBag, 
  Table, 
  BarChart3,
  Menu,
  X,
  LogOut
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

const navItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'users', icon: Users, label: 'Personel' },
  { id: 'products', icon: ShoppingBag, label: 'Ürünler' },
  { id: 'tables', icon: Table, label: 'Masalar' },
  { id: 'reports', icon: BarChart3, label: 'Raporlar' },
]

interface AdminLayoutProps {
  children: React.ReactNode
  activeTab?: string
  onTabChange?: (tabId: string) => void
}

export function AdminLayout({ 
  children, 
  activeTab = 'dashboard', 
  onTabChange 
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { logout } = useAuthStore()
  
  const handleTabChange = (tabId: string) => {
    if (onTabChange) {
      onTabChange(tabId)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed left-0 top-0 h-full w-64 bg-white shadow-xl z-50 lg:hidden"
            >
              <SidebarContent 
                activeTab={activeTab} 
                onTabChange={(tabId) => {
                  handleTabChange(tabId)
                  setSidebarOpen(false)
                }} 
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block lg:w-64 lg:fixed lg:inset-y-0">
        <div className="h-full bg-white shadow-lg">
          <SidebarContent 
            activeTab={activeTab} 
            onTabChange={handleTabChange} 
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <div className="bg-white shadow-sm px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md hover:bg-gray-100"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">Admin</span>
              <button 
                onClick={() => logout()}
                className="p-2 rounded-md hover:bg-gray-100"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>

        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

interface SidebarContentProps {
  activeTab: string
  onTabChange: (tabId: string) => void
}

function SidebarContent({ activeTab, onTabChange }: SidebarContentProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Restoran
        </h1>
      </div>
      
      <nav className="flex-1 px-4">
        {navItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: 4 }}
            onClick={() => onTabChange(item.id)}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-xl mb-2
              transition-all duration-200
              ${activeTab === item.id
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
              }
            `}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
          </motion.button>
        ))}
      </nav>
    </div>
  )
}






