import Placeholder from '../components/Placeholder';
import { useAuth } from '../auth';
import StudentLessonNotes from './student/StudentLessonNotes';

export default function LessonNotes() {
  const { user } = useAuth();
  if (user.role === 'student') return <StudentLessonNotes />;

  return (
    <Placeholder
      title="Lesson notes"
      owner="Person B"
      columns={['Title', 'Uploaded']}
      rows={[['Week 1 notes', '2026-11-10 09:00']]}
    />
  );
}