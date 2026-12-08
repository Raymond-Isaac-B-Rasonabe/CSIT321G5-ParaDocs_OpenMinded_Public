import Placeholder from '../../components/Placeholder';

export default function ManageUsers() {
  return (
    <Placeholder
      title="Manage users"
      owner="Person C"
      columns={['Name', 'Email']}
      rows={[['Ana Reyes', 'ana@test.com'], ['Mr. Cruz', 'teacher@test.com']]}
    />
  );
}