import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

/**
 * Список /api/organizations/{id}/{resource} для каждой из перечисленных
 * организаций: { [orgId]: [...] }. Уже загруженное повторно не запрашивается.
 */
export default function useOrganizationLists(resource, organizationIds) {
  const [lists, setLists] = useState({});
  const requested = useRef(new Set());
  const key = [...new Set(organizationIds.filter(Boolean).map(String))].join(',');

  useEffect(() => {
    key.split(',').filter(Boolean).forEach((orgId) => {
      if (requested.current.has(orgId)) return;
      requested.current.add(orgId);
      api
        .get(`/api/organizations/${orgId}/${resource}`)
        .then((r) => setLists((prev) => ({ ...prev, [orgId]: Array.isArray(r.data) ? r.data : [] })))
        .catch(() => requested.current.delete(orgId));
    });
  }, [resource, key]);

  return lists;
}
