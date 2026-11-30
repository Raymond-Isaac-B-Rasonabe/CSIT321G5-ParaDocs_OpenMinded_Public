import { useAuth } from '../auth';
import StudentLessonNotes from './student/StudentLessonNotes';
import TeacherLessonNotes from './teacher/LessonNotes';

export default function LessonNotes() {
  const { user } = useAuth();
  if (user.role === 'student') return <StudentLessonNotes />;
  return <TeacherLessonNotes />;
}