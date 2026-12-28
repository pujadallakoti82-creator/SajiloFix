import { useCallback, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from './lib/api';
import type { User } from './types';
import { DashboardShell } from './components/DashboardShell';
import { PublicLayout } from './components/PublicLayout';
import { AboutPage } from './pages/AboutPage';
import {
  AdminComplaintsPage,
  AdminMessagesPage,
  AdminOverviewPage,
  AdminUsersStaffPage,
} from './pages/AdminDashboardPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { CitizenDashboardPage } from './pages/CitizenDashboardPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicIssuesPage } from './pages/PublicIssuesPage';
import { ReportProblemPage } from './pages/ReportProblemPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';

function useLocationRoute() {
  const [url, setUrl] = useState(() => window.location.pathname + window.location.search);

  useEffect(() => {
    const handler = () => setUrl(window.location.pathname + window.location.search);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setUrl(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const [pathname, searchStr = ''] = url.split('?');
  const searchParams = new URLSearchParams(searchStr);
  return { pathname: pathname || '/', searchParams, navigate };
}

function NotFoundView({ navigate }: { navigate: (to: string) => void }) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="font-mono-data text-sm font-semibold text-[#159A91]">404</p>
      <h1 className="mt-2 text-3xl font-bold text-[#173B57]">Page not found</h1>
      <p className="mt-3 text-sm text-[#475569]">
        The page you requested does not exist or may have moved.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg cursor-pointer"
      >
        Return Home
      </button>
    </div>
  );
}

function AccessDeniedView({
  navigate,
  user,
}: {
  navigate: (to: string) => void;
  user: User;
}) {
  const home = user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/dashboard';
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="font-mono-data text-sm font-semibold text-[#B91C1C]">403</p>
      <h1 className="mt-2 text-2xl font-bold text-[#173B57]">Access restricted</h1>
      <p className="mt-3 text-sm text-[#475569]">
        Your current role ({user.role}) does not have permission to view this section.
      </p>
      <button
        type="button"
        onClick={() => navigate(home)}
        className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg cursor-pointer"
      >
        Go to My Dashboard
      </button>
    </div>
  );
}

export default function App() {
  const { pathname, searchParams, navigate } = useLocationRoute();
  const [user, setUser] = useState<User | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [booting, setBooting] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User | null; unreadNotifications: number }>('/api/auth/me');
      setUser(res.user);
      setUnreadCount(res.unreadNotifications);
    } catch {
      setUser(null);
      setUnreadCount(0);
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
    setUnreadCount(0);
    navigate('/');
  }

  function handleAuthenticated(nextUser: User, redirectTo?: string) {
    setUser(nextUser);
    void refreshMe();
    navigate(redirectTo || '/dashboard');
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] text-[#173B57]">
        <p className="text-sm font-medium">Loading SajiloFix...</p>
      </div>
    );
  }

  // Complaint detail route (/issues/:code)
  const issueDetailMatch = pathname.match(/^\/issues\/([^/]+)$/);
  if (issueDetailMatch) {
    const idOrCode = decodeURIComponent(issueDetailMatch[1]);
    if (user) {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle={`Complaint ${idOrCode}`}
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          <ComplaintDetailPage
            idOrCode={idOrCode}
            user={user}
            navigate={navigate}
            onUpdated={() => void refreshMe()}
          />
        </DashboardShell>
      );
    }
    return (
      <PublicLayout currentPath="/issues" navigate={navigate} user={null}>
        <ComplaintDetailPage idOrCode={idOrCode} user={null} navigate={navigate} />
      </PublicLayout>
    );
  }

  // Public routes
  if (pathname === '/') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <HomePage navigate={navigate} />
      </PublicLayout>
    );
  }

  if (pathname === '/issues') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <PublicIssuesPage
          navigate={navigate}
          initialCategory={searchParams.get('category') || 'all'}
        />
      </PublicLayout>
    );
  }

  if (pathname === '/about') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <AboutPage navigate={navigate} />
      </PublicLayout>
    );
  }

  if (pathname === '/how-it-works') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <HowItWorksPage navigate={navigate} />
      </PublicLayout>
    );
  }

  if (pathname === '/contact') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <ContactPage />
      </PublicLayout>
    );
  }

  if (pathname === '/login') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <LoginPage
          navigate={navigate}
          onAuthenticated={handleAuthenticated}
          nextPath={searchParams.get('next') || undefined}
        />
      </PublicLayout>
    );
  }

  if (pathname === '/register') {
    return (
      <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
        <RegisterPage navigate={navigate} onAuthenticated={handleAuthenticated} />
      </PublicLayout>
    );
  }

  // Protected routes require authentication
  const protectedPaths = [
    '/dashboard',
    '/report',
    '/notifications',
    '/profile',
    '/staff',
    '/admin',
    '/admin/complaints',
    '/admin/users',
    '/admin/messages',
  ];
  if (protectedPaths.includes(pathname) && !user) {
    return (
      <PublicLayout currentPath="/login" navigate={navigate} user={null}>
        <LoginPage
          navigate={navigate}
          onAuthenticated={handleAuthenticated}
          nextPath={pathname}
        />
      </PublicLayout>
    );
  }

  if (user) {
    if (pathname === '/report') {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle="Report a Problem"
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          <ReportProblemPage navigate={navigate} onSubmitted={() => void refreshMe()} />
        </DashboardShell>
      );
    }

    if (pathname === '/dashboard') {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle="Citizen Dashboard"
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          <CitizenDashboardPage user={user} navigate={navigate} />
        </DashboardShell>
      );
    }

    if (pathname === '/notifications') {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle="Notifications"
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          <NotificationsPage navigate={navigate} onCountChange={setUnreadCount} />
        </DashboardShell>
      );
    }

    if (pathname === '/profile') {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle="Profile & Security"
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          <ProfilePage user={user} onUserUpdated={setUser} />
        </DashboardShell>
      );
    }

    if (pathname === '/staff') {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle="Maintenance Staff"
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          {user.role === 'staff' ? (
            <StaffDashboardPage user={user} navigate={navigate} />
          ) : (
            <AccessDeniedView navigate={navigate} user={user} />
          )}
        </DashboardShell>
      );
    }

    if (pathname.startsWith('/admin')) {
      return (
        <DashboardShell
          user={user}
          currentPath={pathname}
          unreadNotifications={unreadCount}
          pageTitle={
            pathname === '/admin/complaints'
              ? 'Complaint Management'
              : pathname === '/admin/users'
                ? 'Users & Staff'
                : pathname === '/admin/messages'
                  ? 'Contact Messages'
                  : 'Admin Dashboard'
          }
          navigate={navigate}
          onLogout={() => void handleLogout()}
        >
          {user.role !== 'admin' ? (
            <AccessDeniedView navigate={navigate} user={user} />
          ) : pathname === '/admin' ? (
            <AdminOverviewPage navigate={navigate} />
          ) : pathname === '/admin/complaints' ? (
            <AdminComplaintsPage navigate={navigate} />
          ) : pathname === '/admin/users' ? (
            <AdminUsersStaffPage />
          ) : pathname === '/admin/messages' ? (
            <AdminMessagesPage />
          ) : (
            <NotFoundView navigate={navigate} />
          )}
        </DashboardShell>
      );
    }
  }

  return (
    <PublicLayout currentPath={pathname} navigate={navigate} user={user}>
      <NotFoundView navigate={navigate} />
    </PublicLayout>
  );
}
