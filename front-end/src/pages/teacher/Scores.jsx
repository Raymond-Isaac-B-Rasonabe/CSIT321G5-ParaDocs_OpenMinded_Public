import Placeholder from '../../components/Placeholder';

export default function Scores() {
  return (
    <Placeholder
      title="Scores"
      owner="Person B"
      columns={['Student', 'Score / 20']}
      rows={[['Ana Reyes', '18'], ['Ben Lim', '16']]}
    />
  );
}