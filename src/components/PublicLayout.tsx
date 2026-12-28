import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from '../types';
import { useLanguage } from '../lib/i18n';
import { BrandMark } from './BrandMark';
import { LanguageSwitch } from './LanguageSwitch';

interface PublicLayoutProps {
  currentPath: string;
  navigate: (to: string) => void;
  user: User | null;
  children: React.ReactNode;
}

export function PublicLayout({ currentPath, navigate, user, children }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  const navItems = [
    { label: t('navHome'), href: '/' },
    { label: t('navIssues'), href: '/issues' },
    { label: t('navHow'), href: '/how-it-works' },
    { label: t('navAbout'), href: '/about' },
    { label: t('navContact'), href: '/contact' },
  ];

  const dashboardHref =
    user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark />
            <span className="font-[Plus_Jakarta_Sans] text-lg font-bold tracking-tight text-[#173B57] whitespace-nowrap">
              SajiloFix
            </span>
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active =
                item.href === '/'
                  ? currentPath === '/'
                  : currentPath.startsWith(item.href);
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#173B57] border-[#159A91]'
                      : 'text-[#475569] border-transparent hover:text-[#173B57]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language switcher + Primary action */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <LanguageSwitch />
            <button
              type="button"
              onClick={() => navigate(user ? dashboardHref : '/login')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? t('navDashboard') : t('navSignIn')}
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <LanguageSwitch />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-2 text-[#173B57] rounded-lg hover:bg-[#F5F7FA]"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(item.href);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg ${
                  currentPath === item.href
                    ? 'bg-[#EEF5F7] text-[#173B57]'
                    : 'text-[#475569] hover:bg-[#F5F7FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(user ? dashboardHref : '/login');
              }}
              className="w-full mt-2 px-4 py-2.5 text-sm font-medium text-white bg-[#173B57] rounded-lg"
            >
              {user ? t('navDashboard') : t('navSignIn')}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#173B57] text-slate-200 border-t border-[#102B40]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark dark />
              <span className="font-[Plus_Jakarta_Sans] text-lg font-bold text-white">
                SajiloFix
              </span>
            </div>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {t('footerDesc')}
            </p>
            <p className="text-xs text-slate-400">
              support@sajilofix.org · +977-9700000820
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t('footerPlatform')}</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <button type="button" onClick={() => navigate('/issues')} className="hover:text-white cursor-pointer">
                  {t('navIssues')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/how-it-works')} className="hover:text-white cursor-pointer">
                  {t('navHow')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  {t('navAbout')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">
                  {t('navContact')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t('footerAccess')}</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <button type="button" onClick={() => navigate('/report')} className="hover:text-white cursor-pointer">
                  {t('navReport')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/login')} className="hover:text-white cursor-pointer">
                  {t('navSignIn')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/register')} className="hover:text-white cursor-pointer">
                  {t('footerCreateCitizen')}
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} {t('footerCopyright')}</span>
            <span>{t('footerDemoNote')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
