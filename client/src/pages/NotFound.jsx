import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <main className="vm-not-found">
      <EmptyState
        title="We can't find that page"
        description="The link may be wrong or the page may have moved."
        action={
          <Link to="/" className="vm-btn vm-btn-primary vm-btn-md">
            Go to home
          </Link>
        }
      />
    </main>
  );
}
