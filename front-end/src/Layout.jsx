import { NavLink, Navigate, Outlet } from 'react-router';
import { useAuth } from './auth';

const NAV = {
  teacher: [
    ['/teacher/dashboard', 'Dashboard'],
    ['/teacher/scores', 'Scores'],
    ['/teacher/students', 'Students'],
    ['/notes', 'Lesson notes'],
    ['/announcements', 'Announcements'],
    ['/teacher/profile', 'Profile'],
  ],
  student: [
    ['/student/dashboard', 'Dashboard'],
    ['/student/scores', 'Scores'],
    ['/notes', 'Lesson notes'],
    ['/announcements', 'Announcements'],
    ['/student/profile', 'Profile'],
  ],
  admin: [
    ['/admin/users', 'Users'],
    ['/admin/sections', 'Sections'],
    ['/admin/risk-flags', 'Risk flags'],
  ],
};

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
    isActive ? 'bg-royal' : 'hover:bg-white/10'
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen font-sans md:grid md:grid-cols-[230px_1fr]">
      <aside className="flex flex-col bg-navy px-5 py-6 text-white md:min-h-screen">
        <h2 className="text-xl font-bold tracking-tight">OpenMinded</h2>
        <p className="mt-1 text-xs text-lavender">
          {user.fullName} ({user.role})
        </p>

        <nav aria-label="Main" className="mt-6 flex flex-wrap gap-2 md:flex-col md:gap-1.5">
          {NAV[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} className={linkClass}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 md:mt-auto">
          <button
            onClick={logout}
            className="w-full rounded-lg bg-royal py-2 text-sm font-bold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Log Out
          </button>
          <div className="mt-4 hidden gap-1.5 md:flex" aria-hidden="true">
            <span className="h-1.5 w-3 rounded-full bg-lavender/80" />
            <span className="h-1.5 w-3 rounded-full bg-lavender/80" />
            <span className="h-1.5 w-7 rounded-full bg-iris" />
          </div>
        </div>
      </aside>

      <main className="bg-white px-6 py-8 md:px-10">
        <Outlet />
      </main>
    </div>
  );
}