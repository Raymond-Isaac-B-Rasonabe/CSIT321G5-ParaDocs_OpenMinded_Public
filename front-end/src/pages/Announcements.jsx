import { useAuth } from '../auth';
import StudentAnnouncements from './student/StudentAnnouncements';
import TeacherAnnouncements from './teacher/Announcements';

export default function Announcements() {
  const { user } = useAuth();
  if (user.role === 'student') return <StudentAnnouncements />;
  return <TeacherAnnouncements />;
}