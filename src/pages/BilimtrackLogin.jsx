import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { startBilimtrackLogin } from '../services/bilimtrack';
import { Alert, Loading } from '../components/ui';

export default function BilimtrackLogin() {
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from');

  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      startBilimtrackLogin(from);
    } catch (err) {
      setError(err.message);
    }
  }, [from]);

  return (
    <div className="rp-page rp-root rp-center">
      <div className="rp-stack">
        {error ? <Alert kind="error">{error}</Alert> : <Loading>Переходим в Bilimtrack…</Loading>}
      </div>
    </div>
  );
}
