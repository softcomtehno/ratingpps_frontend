import useAuthToken from './useAuthToken';
import useUserRole from './useUserRole';
import { unitTerms } from '../utils/terms';

// Названия для организации, за которую действует вошедший пользователь.
export default function useUnitTerms() {
  const token = useAuthToken();
  const { organization } = useUserRole(token);
  return unitTerms(organization?.type);
}
