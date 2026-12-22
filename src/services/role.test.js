import { describe, it, expect, vi, afterEach } from 'vitest';
import api from './api';
import { loadRole } from './role';

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

describe('loadRole', () => {
  it('не меняет организацию, если за время запроса сменился вход', async () => {
    localStorage.setItem('token', 'first');
    const get = vi.spyOn(api, 'get').mockImplementation(() => {
      localStorage.setItem('token', 'second');
      return Promise.resolve({ data: { organizations: [{ id: 1 }, { id: 2 }] } });
    });

    await loadRole();

    expect(localStorage.getItem('organizationId')).toBeNull();
    expect(get).toHaveBeenCalledTimes(1);
  });
});
