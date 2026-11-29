import Placeholder from '../components/Placeholder';

export default function LessonNotes() {
  return (
    <Placeholder
      title="Lesson notes"
      owner="Person B"
      columns={['Title', 'Uploaded']}
      rows={[['Week 1 notes', '2026-11-10 09:00']]}
    />
  );
}