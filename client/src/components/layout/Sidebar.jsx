import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, CreditCard, Settings, LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/bills', label: 'Contas', icon: Receipt },
  { to: '/payments', label: 'Pagamentos', icon: CreditCard },
  { to: '/settings', label: 'Configurações', icon: Settings },
];

export function Sidebar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside className="hidden md:flex fixed left-0 top-0 z-30 h-screen w-56 flex-col border-r bg-card shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 h-14 px-4 border-b">
        <span className="font-bold tracking-tight text-base select-none">NexoContas</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-0.5 p-3 pt-4">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t">
        <div className="px-3 py-1 text-xs text-muted-foreground mb-2 truncate">{user?.username}</div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sair
        </button>
      </div>
    </aside>
  );
}
