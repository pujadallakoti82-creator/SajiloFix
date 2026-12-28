import { useState } from 'react';
import {
  Bell,
  ClipboardList,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PlusCircle,
  User as UserIcon,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { User } from '../types';
import { useLanguage } from '../lib/i18n';
import { BrandMark } from './BrandMark';
import { LanguageSwitch } from './LanguageSwitch';

interface DashboardShellProps {
  user: User;
  currentPath: string;
  unreadNotifications: number;
  pageTitle: string;
  navigate: (to: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

export function DashboardShell({
  user,
  currentPath,
  unreadNotifications,
  pageTitle,
  navigate,
  onLogout,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t } = useLanguage();

  const navItems: NavItem[] =
    user.role === 'admin'
      ? [
          { label: t('dashOverview'), href: '/admin', icon: LayoutDashboard },
          { label: t('dashComplaints'), href: '/admin/complaints', icon: ClipboardList },
          { label: t('dashUsersStaff'), href: '/admin/users', icon: Users },
          { label: t('dashMessages'), href: '/admin/messages', icon: Mail },
          { label: t('dashNotifications'), href: '/notifications', icon: Bell },
          { label: t('dashProfile'), href: '/profile', icon: UserIcon },
          { label: t('dashPublicSite'), href: '/issues', icon: Globe },
        ]
      : user.role === 'staff'
        ? [
            { label: t('dashAssignedTasks'), href: '/staff', icon: Wrench },
            { label: t('dashNotifications'), href: '/notifications', icon: Bell },
            { label: t('dashProfile'), href: '/profile', icon: UserIcon },
            { label: t('dashPublicSite'), href: '/issues', icon: Globe },
          ]
        : [
            { label: t('dashMyDashboard'), href: '/dashboard', icon: LayoutDashboard },
            { label: t('dashReportProblem'), href: '/report', icon: PlusCircle },
            { label: t('dashNotifications'), href: '/notifications', icon: Bell },
            { label: t('dashProfile'), href: '/profile', icon: UserIcon },
            { label: t('dashPublicSite'), href: '/issues', icon: Globe },
          ];

  const roleLabel =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'staff'
        ? user.department || 'Maintenance Staff'
        : 'Citizen';

  function renderNavList(closeOnClick = false) {
    return (
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Dashboard navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = currentPath === item.href || (item.href === '/admin/complaints' && currentPath.startsWith('/admin/complaints'));
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                if (closeOnClick) setSidebarOpen(false);
                navigate(item.href);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#173B57] text-white'
                  : 'text-[#334155] hover:bg-[#F5F7FA] hover:text-[#173B57]'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {item.label}
              </span>
              {item.href === '/notifications' && unreadNotifications > 0 && (
                <span
                  className={`font-mono-data text-xs font-semibold ${
                    active ? 'text-[#5EEAD4]' : 'text-[#159A91]'
                  }`}
                >
                  {unreadNotifications}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E2E8F0]">
        <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
          >
            <BrandMark />
            <span className="font-[Plus_Jakarta_Sans] text-lg font-bold tracking-tight text-[#173B57]">
              SajiloFix
            </span>
          </button>
        </div>

        {renderNavList()}

        <div className="p-4 border-t border-[#E2E8F0] space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-[#0F172A] truncate">{user.fullName}</p>
            <p className="text-xs text-[#64748B] truncate">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {t('navSignOut')}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white flex flex-col border-r border-[#E2E8F0] shadow-xl">
            <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-[Plus_Jakarta_Sans] text-lg font-bold text-[#173B57]">
                  SajiloFix
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-[#475569] rounded-lg hover:bg-[#F5F7FA]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(true)}
            <div className="p-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#173B57] rounded-lg hover:bg-[#F5F7FA]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-[#173B57] truncate">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageSwitch />
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#334155] hover:bg-[#F5F7FA] rounded-lg transition-colors cursor-pointer"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="font-mono-data text-xs font-semibold text-[#159A91]">
                  {unreadNotifications}
                </span>
              )}
            </button>
            {user.role === 'citizen' && (
              <button
                type="button"
                onClick={() => navigate('/report')}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#159A91] hover:bg-[#107C75] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                {t('dashNewReport')}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
