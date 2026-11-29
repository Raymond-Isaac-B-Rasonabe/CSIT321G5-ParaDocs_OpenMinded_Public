import Placeholder from '../../components/Placeholder';

export default function MyScores() {
  return (
    <Placeholder
      title="My scores"
      owner="Person B"
      columns={['Assessment', 'Topic', 'Score']}
      rows={[['Quiz 1', 'ERD', '18 / 20'], ['Quiz 2', 'UML', '17 / 20']]}
    />
  );
}