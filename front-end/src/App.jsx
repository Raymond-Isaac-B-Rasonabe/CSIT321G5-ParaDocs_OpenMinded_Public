import { Link, Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth';
import Layout from './Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import StudentDashboard from './pages/student/Dashboard';
import StudentProfile from './pages/student/Profile';
import Dashboard from './pages/teacher/Dashboard';
import StudentDetail from './pages/teacher/StudentDetail';
import TeacherStudents from './pages/teacher/Students';
import Scores from './pages/teacher/Scores';
import TeacherProfile from './pages/teacher/Profile';
import MyScores from './pages/student/MyScores';
import Announcements from './pages/Announcements';
import LessonNotes from './pages/LessonNotes';
import ManageUsers from './pages/admin/ManageUsers';
import ManageSections from './pages/admin/ManageSections';
import RiskFlags from './pages/admin/RiskFlags';

function Home() {
  const { user } = useAuth();
  const to = {
    teacher: '/teacher/dashboard',
    student: '/student/dashboard',
    admin: '/admin/users',
  }[user.role];
  return <Navigate to={to} replace />;
}

function NotFound() {
  return (
    <div>
      <h1>Page not found</h1>
      <Link to="/">Back to home</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/teacher/dashboard" element={<Dashboard />} />
        <Route path="/teacher/dashboard/:sectionId" element={<Dashboard />} />
        <Route path="/teacher/students" element={<TeacherStudents />} />
        <Route path="/teacher/students/:id" element={<StudentDetail />} />
        <Route path="/teacher/profile" element={<TeacherProfile />} />
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<StudentProfile />} />
        <Route path="/teacher/scores" element={<Scores />} />
        <Route path="/student/scores" element={<MyScores />} />
        <Route path="/announcements" element={<Announcements />} />
        <Route path="/notes" element={<LessonNotes />} />
        <Route path="/admin/users" element={<ManageUsers />} />
        <Route path="/admin/sections" element={<ManageSections />} />
        <Route path="/admin/risk-flags" element={<RiskFlags />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}