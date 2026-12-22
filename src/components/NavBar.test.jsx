import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, renderHook, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../services/api';
import useUserRole from '../hooks/useUserRole';
import NavBar from './NavBar';
import PrivateRoute from './PrivateRoute';

const auth = vi.hoisted(() => ({ token: 'jwt' }));
vi.mock('../hooks/useAuthToken', () => ({ default: () => auth.token }));
vi.mock('../hooks/useTheme', () => ({ default: () => ['light', () => {}] }));

afterEach(() => { cleanup(); auth.token = 'jwt'; localStorage.clear(); vi.restoreAllMocks(); });

// Как бэкенд: админ считается только для организации из заголовка.
const adminOfFirst = () => vi.spyOn(api, 'get').mockImplementation((url, config) => {
  const organization = config?.skipOrganization ? null : localStorage.getItem('organizationId');
  const roles = organization === '1' ? ['admin', 'teacher'] : ['teacher'];
  return Promise.resolve({ data: { role: roles[0], roles, organizations: [{ id: 1, name: 'А' }, { id: 2, name: 'Б' }] } });
});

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

describe('роли в выбранной организации', () => {
  it('показывает «Админ Панель» админу организации, работающему ещё в одной', async () => {
    localStorage.setItem('organizationId', '1');
    adminOfFirst();
    openMenu();

    expect(await screen.findByRole('link', { name: 'Админ Панель' })).toBeInTheDocument();
  });

  it('не выгоняет такого админа из /admin при первом заходе', async () => {
    adminOfFirst();
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/Authorization" element={<div>auth page</div>} />
          <Route path="/admin" element={<PrivateRoute allowedRoles={['admin']}><div>private page</div></PrivateRoute>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('private page')).toBeInTheDocument();
    expect(localStorage.getItem('organizationId')).toBe('1');
  });
});

describe('смена входа', () => {
  it('не даёт запоздавшему ответу прежнего входа заменить меню', async () => {
    let late;
    const get = vi.spyOn(api, 'get').mockImplementationOnce(() => new Promise((resolve) => { late = resolve; }));
    get.mockResolvedValue({ data: { roles: ['teacher'], organizations: [] } });
    const view = render(<MemoryRouter><NavBar /></MemoryRouter>);
    auth.token = 'other';
    view.rerender(<MemoryRouter><NavBar /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    await screen.findByRole('link', { name: 'Личный кабинет' });

    await act(async () => late({ data: { roles: ['admin'], organizations: [] } }));

    expect(screen.queryByRole('link', { name: 'Админ Панель' })).not.toBeInTheDocument();
  });
});
