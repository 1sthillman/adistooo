import { motion } from 'framer-motion'
import { Users, Clock, Check, ChefHat } from 'lucide-react'

interface Table {
  id: string
  table_number: number
  name: string
  status: 'empty' | 'occupied' | 'ready' | 'served'
  category?: string
  current_order_id?: string
}

const tableColors = {
  empty: 'from-blue-400 to-blue-600',
  occupied: 'from-purple-400 to-purple-600',
  ready: 'from-green-400 to-green-600',
  served: 'from-orange-400 to-orange-600',
}

const tableIcons = {
  empty: Users,
  occupied: Clock,
  ready: Check,
  served: ChefHat
}

interface TableGridProps {
  tables: Table[]
  onTableClick?: (table: Table) => void
}

export function TableGrid({ tables, onTableClick }: TableGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {tables.map((table) => {
        const Icon = tableIcons[table.status];
        
        return (
          <motion.div
            key={table.id}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onTableClick && onTableClick(table)}
            className="relative group"
          >
            <div className={`
              relative overflow-hidden rounded-2xl p-6 cursor-pointer
              bg-gradient-to-br ${tableColors[table.status]}
              shadow-lg hover:shadow-xl transition-all duration-300
            `}>
              <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
              
              <div className="relative z-10 text-center">
                <div className="text-3xl font-bold text-white mb-2">
                  {table.table_number}
                </div>
                <div className="text-white/80 text-sm">
                  {table.name}
                </div>
                
                {table.category && (
                  <div className="mt-1 text-xs text-white/60">
                    {table.category}
                  </div>
                )}
                
                {/* Status Icon */}
                <div className="mt-4 flex justify-center">
                  <Icon className="w-6 h-6 text-white/80" />
                </div>
                
                {/* Status Label */}
                <div className="mt-2 text-xs font-medium text-white/90">
                  {table.status === 'empty' && 'BOŞ'}
                  {table.status === 'occupied' && 'DOLU'}
                  {table.status === 'ready' && 'HAZIR'}
                  {table.status === 'served' && 'SERVİS EDİLDİ'}
                </div>
              </div>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}






