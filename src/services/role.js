import api from './api';
import { getToken } from './auth';
import { reconcileOrganization } from './organization';

/**
 * Роли зависят от организации из заголовка, а сохранённый выбор мог устареть.
 * Поэтому сначала запрос без заголовка (список организаций), затем, когда выбор
 * приведён в порядок, запрос с выбранной организацией.
 */
export async function loadRole() {
  const token = getToken();
  const { data } = await api.get('/api/get/role', { skipOrganization: true });
  // Пока шёл запрос, вошли под другим аккаунтом: его выбор не трогаем.
  if (getToken() !== token) return data;
  const chosen = reconcileOrganization(data?.organizations ?? []);
  if (!chosen) return data;
  return (await api.get('/api/get/role')).data;
}
