import { Dumbbell, Home, User, Users } from 'lucide-react';
import { AppTab } from '../types/gym';
import { BrandCrest } from './BrandCrest';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'comunidad', label: 'Comunidad', icon: Users },
  { id: 'rutinas', label: 'Rutinas', icon: Dumbbell },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <>
      {/* Desktop Side Rail (keeps 1440px view cohesive without shrinking mobile UI into a tiny card) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-[#0B0B0B] border-r border-white/10 p-6 z-30">
        <div className="mb-10">
          <BrandCrest size="md" showWordmark />
        </div>
        <nav className="space-y-2 flex-1" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                className={`w-full min-h-[48px] px-4 rounded-xl flex items-center gap-3 font-medium text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF0000] text-white font-semibold'
                    : 'text-[#B3B3B3] hover:text-white hover:bg-[#121212]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Fixed Bottom Navigation (<= 64px height, 44px+ hitboxes) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#121212]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center px-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
                active ? 'text-[#FF0000]' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
