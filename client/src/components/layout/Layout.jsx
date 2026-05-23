import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';

export function Layout({ children }) {
  return (
    <div className="min-h-screen bg-background md:pl-56">
      <Sidebar />
      <div className="flex flex-col min-w-0">
        <main className="flex-1 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
