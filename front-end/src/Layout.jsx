import { NavLink, Navigate, Outlet } from 'react-router';
import { useAuth } from './auth';

const NAV = {
  teacher: [
    ['/teacher/dashboard', 'Class dashboard'],
    ['/teacher/scores', 'Scores'],
    ['/announcements', 'Announcements'],
    ['/notes', 'Lesson notes'],
  ],
  student: [
    ['/student/scores', 'My scores'],
    ['/announcements', 'Announcements'],
    ['/notes', 'Lesson notes'],
  ],
  admin: [
    ['/admin/users', 'Users'],
    ['/admin/sections', 'Sections'],
    ['/admin/risk-flags', 'Risk flags'],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="shell">
      <aside>
        <h2>OpenMinded</h2>
        <p>
          {user.fullName} ({user.role})
        </p>
        {NAV[user.role].map(([to, label]) => (
          <NavLink key={to} to={to}>
            {label}
          </NavLink>
        ))}
        <button onClick={logout}>Log out</button>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}