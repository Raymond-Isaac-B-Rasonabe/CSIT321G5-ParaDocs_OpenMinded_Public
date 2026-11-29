import Placeholder from '../../components/Placeholder';

export default function ManageSections() {
  return (
    <Placeholder
      title="Manage sections"
      owner="Person C"
      columns={['Course', 'Section', 'Teacher']}
      rows={[['CSIT321', 'G5', 'Mr. Cruz']]}
    />
  );
}