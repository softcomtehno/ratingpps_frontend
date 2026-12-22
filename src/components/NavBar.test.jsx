import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import useUserRole from '../hooks/useUserRole';
import NavBar from './NavBar';

vi.mock('../hooks/useAuthToken', () => ({ default: () => 'jwt' }));
vi.mock('../hooks/useTheme', () => ({ default: () => ['light', () => {}] }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const answer = (data) => vi.spyOn(api, 'get').mockResolvedValue({ data });
const openMenu = () => {
  render(<MemoryRouter><NavBar /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
};

describe('меню по нескольким ролям', () => {
  it('пускает директора с ролью админа и в /admin, и в /director', async () => {
    answer({ role: 'admin', roles: ['admin', 'director', 'teacher'], organizations: [] });
    openMenu();

    expect(await screen.findByRole('link', { name: 'Админ Панель' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: /Панель директора|Панель руководителя|Панель зав/ })).toHaveAttribute('href', '/director');
    expect(screen.getAllByRole('link', { name: 'Личный кабинет' })).toHaveLength(1);
  });

  it('берёт одну роль, если бэкенд не прислал список', async () => {
    answer({ role: 'expert', organizations: [] });
    openMenu();

    expect(await screen.findByRole('link', { name: 'Панель эксперта' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Админ Панель' })).not.toBeInTheDocument();
  });
});

describe('useUserRole', () => {
  it.each([
    [{ role: 'admin', roles: ['admin', 'director'] }, ['admin', 'director']],
    [{ role: 'teacher' }, ['teacher']],
    [{}, []],
  ])('отдаёт роли из ответа %j', async (data, roles) => {
    answer(data);
    const { result } = renderHook(() => useUserRole('jwt'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.roles).toEqual(roles);
  });
});
