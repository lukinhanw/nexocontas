import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, CreditCard, Settings, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/bills', label: 'Contas', icon: Receipt },
  { to: '/payments', label: 'Pagamentos', icon: CreditCard },
  { to: '/settings', label: 'Config', icon: Settings },
];

export function MobileNav() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t bg-card flex">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            cn(
              'flex-1 flex flex-col items-center justify-center py-2 gap-1 text-xs font-medium transition-colors',
              isActive ? 'text-foreground' : 'text-muted-foreground'
            )
          }
        >
          <Icon className="h-5 w-5" />
          {label}
        </NavLink>
      ))}

      <button
        onClick={handleLogout}
        className="flex-1 flex flex-col items-center justify-center py-2 gap-1 text-xs font-medium transition-colors text-muted-foreground"
      >
        <LogOut className="h-5 w-5" />
        Sair
      </button>
    </nav>
  );
}
