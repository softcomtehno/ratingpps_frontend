import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { startBilimtrackLogin } from '../services/bilimtrack';

export default function BilimtrackLogin() {
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from');

  useEffect(() => {
    startBilimtrackLogin(from);
  }, [from]);

  return (
    <div className="rp-page rp-root rp-center">
      <div className="rp-card">
        <div className="rp-loading" role="status">
          <span className="rp-spinner" aria-hidden="true" />Переходим в Bilimtrack…
        </div>
      </div>
    </div>
  );
}
