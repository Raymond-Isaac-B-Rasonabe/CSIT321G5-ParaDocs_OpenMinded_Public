import Placeholder from '../components/Placeholder';

export default function Announcements() {
  return (
    <Placeholder
      title="Announcements"
      owner="Person B"
      columns={['Title', 'Posted']}
      rows={[['Quiz on Friday', '2026-11-10 10:00']]}
    />
  );
}