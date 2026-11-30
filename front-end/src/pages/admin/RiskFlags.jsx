import Placeholder from '../../components/Placeholder';

export default function RiskFlags() {
  return (
    <Placeholder
      title="Risk flags"
      owner="Person C"
      columns={['Student', 'Reason']}
      rows={[['Carla Tan', 'Average is below the class mean']]}
    />
  );
}