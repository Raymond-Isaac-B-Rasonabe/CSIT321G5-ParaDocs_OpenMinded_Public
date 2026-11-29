import Placeholder from '../components/Placeholder';
import { useAuth } from '../auth';
import StudentAnnouncements from './student/StudentAnnouncements';

export default function Announcements() {
  const { user } = useAuth();
  if (user.role === 'student') return <StudentAnnouncements />;

  return (
    <Placeholder
      title="Announcements"
      owner="Person B"
      columns={['Title', 'Posted']}
      rows={[['Quiz on Friday', '2026-11-10 10:00']]}
    />
  );
}