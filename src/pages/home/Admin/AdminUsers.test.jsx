import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../../../services/api';
import { chooseOption } from '../../../test/chooseOption';
import Admin from './Admin';
import AdminUsers from './AdminUsers';

vi.mock('../../../components/NavBar', () => ({ default: () => null }));
const session = vi.hoisted(() => ({ value: {}, token: '' }));
vi.mock('../../../hooks/useAuthToken', () => ({ default: () => session.token }));
vi.mock('../../../hooks/useUserRole', () => ({ default: () => session.value }));

const jwt = (username) => `h.${btoa(JSON.stringify({ username }))}.s`;

const orgs = [{ id: 1, name: 'Комтехно', type: 'college' }, { id: 2, name: 'МУИТ', type: 'university' }];
const person = {
  id: 7, fullName: 'Асанов Асан', email: 'asan@x.kg', linked: true,
  organizations: [{ id: 2, name: 'МУИТ' }],
  isSuperAdmin: false, adminOrganizationIds: [1], directorInstituteIds: [], expert: null,
};
const me = {
  ...person, id: 1, fullName: 'Осмонов Тимур', email: 'me@x.kg', isSuperAdmin: true, adminOrganizationIds: [],
};
const request = {
  id: 4, fullName: 'Бекова Айна', email: 'aina@bt.kg', createdAt: '2026-12-21T10:00:00+06:00',
  candidates: [{ teacherId: 31, fullName: 'Бекова А.', email: 'old@x.kg', answers: 12 }],
};

let answers;

beforeEach(() => {
  session.value = { isSuperAdmin: true, loading: false };
  session.token = jwt('me@x.kg');
  answers = {
    '/api/admin/users': { items: [person, me], total: 2 },
    '/api/admin/link-requests': [],
    '/api/organizations': orgs,
    '/api/organizations/2/institutes': [{ id: 20, name: 'Институт ИТ' }],
  };
  vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: answers[url] }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const show = (element) => render(<MemoryRouter>{element}</MemoryRouter>);
const usersCalls = () => api.get.mock.calls.filter(([url]) => url === '/api/admin/users');
const editRolesOf = async (name) =>
  fireEvent.click(await screen.findByRole('button', { name: `Роли: ${name}` }));

describe('admin panel', () => {
  it('показывает карточку «Пользователи» только суперадмину', () => {
    show(<Admin />);
    expect(screen.getByRole('link', { name: /Пользователи/ })).toHaveAttribute('href', '/admin/users');
    cleanup();

    session.value = { isSuperAdmin: false, loading: false };
    show(<Admin />);
    expect(screen.queryByRole('link', { name: /Пользователи/ })).not.toBeInTheDocument();
  });
});

describe('page «Пользователи»', () => {
  it('отказывает не суперадмину и ничего не запрашивает', () => {
    session.value = { isSuperAdmin: false, loading: false };
    show(<AdminUsers />);

    expect(screen.getByRole('status')).toHaveTextContent('только суперадминистратору');
    expect(api.get).not.toHaveBeenCalled();
  });

  it('ищет с задержкой 300 мс и фильтрует по организации', async () => {
    show(<AdminUsers />);
    await screen.findByText('Асанов Асан');
    expect(usersCalls()[0][1]).toEqual({ params: { page: 1 }, skipOrganization: true });

    vi.useFakeTimers();
    fireEvent.change(screen.getByLabelText('Поиск'), { target: { value: 'асан' } });
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(usersCalls()).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(usersCalls()).toHaveLength(2);
    vi.useRealTimers();

    chooseOption(screen.getByLabelText('Организация'), '2');
    await waitFor(() => expect(usersCalls().at(-1)[1].params).toEqual({ search: 'асан', organizationId: '2', page: 1 }));
  });

  it('листает по 50 человек', async () => {
    answers['/api/admin/users'] = { items: [person], total: 51 };
    show(<AdminUsers />);

    fireEvent.click(await screen.findByRole('button', { name: 'Вперёд →' }));

    await waitFor(() => expect(usersCalls().at(-1)[1].params.page).toBe(2));
    expect(await screen.findByText('Страница 2 из 2')).toBeInTheDocument();
  });

  it('сохраняет роли одним запросом и обновляет строку', async () => {
    const saved = { ...person, directorInstituteIds: [20], expert: { organizationId: 2, jobTitle: 'Библиотекарь' } };
    const put = vi.spyOn(api, 'put').mockImplementation(() => {
      answers['/api/admin/users'] = { items: [saved, me], total: 2 };
      return Promise.resolve({ data: saved });
    });
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');
    const dialog = screen.getByRole('dialog');

    // для админа предлагаются все организации
    expect(within(dialog).getByRole('checkbox', { name: 'Комтехно' })).toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'МУИТ' })).not.toBeChecked();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'МУИТ' }));
    fireEvent.click(await within(dialog).findByRole('checkbox', { name: 'Институт ИТ' }));
    chooseOption(within(dialog).getByLabelText('Эксперт в организации'), '2');
    fireEvent.change(within(dialog).getByLabelText(/Название роли/), { target: { value: ' Библиотекарь ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith('/api/admin/users/7/roles', {
      isSuperAdmin: false,
      adminOrganizationIds: [1, 2],
      directorInstituteIds: [20],
      expert: { organizationId: 2, jobTitle: 'Библиотекарь' },
    }, { skipOrganization: true });
    expect(screen.getByText('Эксперт: Библиотекарь')).toBeInTheDocument();
    await waitFor(() => expect(usersCalls()).toHaveLength(2));
    expect(api.get).not.toHaveBeenCalledWith('/api/organizations/1/institutes', expect.anything());
  });

  it('блокирует снятие суперадмина с себя', async () => {
    show(<AdminUsers />);
    await editRolesOf('Осмонов Тимур');

    expect(screen.getByRole('checkbox', { name: 'Суперадминистратор' })).toBeDisabled();
    expect(screen.getByText('Снять суперадмина с себя нельзя.')).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }));
    await editRolesOf('Асанов Асан');
    expect(screen.getByRole('checkbox', { name: 'Суперадминистратор' })).toBeEnabled();
  });

  it('показывает ошибку сервера и не закрывает окно', async () => {
    vi.spyOn(api, 'put').mockRejectedValue({ response: { data: { message: 'У эксперта есть корректировки баллов' } } });
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');

    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('У эксперта есть корректировки баллов');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('связывает заявку с выбранным аккаунтом', async () => {
    answers['/api/admin/link-requests'] = [request];
    const post = vi.spyOn(api, 'post').mockImplementation(() => {
      answers['/api/admin/link-requests'] = [];
      return Promise.resolve({ status: 204 });
    });
    show(<AdminUsers />);

    expect(await screen.findByText('Бекова Айна')).toBeInTheDocument();
    expect(screen.getByText('old@x.kg · Наград: 12')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Связать' }));
    expect(post).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog');
    for (const text of ['Бекова Айна', 'Бекова А.', 'old@x.kg', 'наград: 12', 'нельзя отменить']) {
      expect(dialog).toHaveTextContent(text);
    }
    const confirm = within(dialog).getByRole('button', { name: 'Да, связать' });
    fireEvent.click(confirm, { detail: 2 }); // второе нажатие двойного клика
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(confirm, { detail: 1 });

    await waitFor(() => expect(screen.queryByText('Бекова Айна')).not.toBeInTheDocument());
    expect(post).toHaveBeenCalledWith('/api/admin/link-requests/4/resolve', { teacherId: 31 }, { skipOrganization: true });
    expect(usersCalls()).toHaveLength(2);
  });

  it('создаёт новый аккаунт по заявке и показывает отказ сервера', async () => {
    answers['/api/admin/link-requests'] = [request];
    const post = vi.spyOn(api, 'post').mockRejectedValue({ response: { data: { message: 'Аккаунт уже связан' } } });
    show(<AdminUsers />);

    fireEvent.click(await screen.findByRole('button', { name: 'Создать новый аккаунт' }));
    fireEvent.click(screen.getByRole('button', { name: 'Да, создать новый' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Аккаунт уже связан');
    expect(post).toHaveBeenCalledWith('/api/admin/link-requests/4/resolve', { teacherId: null }, { skipOrganization: true });
    expect(screen.getByText('Бекова Айна')).toBeInTheDocument();
  });
});

describe('page «Пользователи»: надёжность', () => {
  it('предлагает для админа все организации, даже без мест работы', async () => {
    answers['/api/admin/users'] = { items: [{ ...person, organizations: [], adminOrganizationIds: [9] }], total: 1 };
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');
    const dialog = screen.getByRole('dialog');

    expect(await within(dialog).findByRole('checkbox', { name: 'Комтехно' })).not.toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'МУИТ' })).not.toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'Организация №9' })).toBeChecked();
    expect(within(dialog).getAllByText('У человека нет мест работы.')).toHaveLength(1);
  });

  it('не даёт закрыть окно, пока роли сохраняются', async () => {
    let finish;
    vi.spyOn(api, 'put').mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

    expect(within(dialog).getByRole('button', { name: 'Отмена' })).toBeDisabled();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(dialog.parentElement);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await act(async () => finish({ data: person }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('пока идёт новый поиск, не показывает прежние результаты', async () => {
    show(<AdminUsers />);
    await screen.findByText('Асанов Асан');

    let finish;
    api.get.mockImplementation((url) =>
      url === '/api/admin/users' ? new Promise((resolve) => { finish = resolve; }) : Promise.resolve({ data: answers[url] }));
    fireEvent.change(screen.getByLabelText('Поиск'), { target: { value: 'бек' } });

    expect(screen.queryByText('Асанов Асан')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Загрузка');
    await waitFor(() => expect(usersCalls()).toHaveLength(2));
    expect(screen.queryByText('Асанов Асан')).not.toBeInTheDocument();
    await act(async () => finish({ data: { items: [], total: 0 } }));
    expect(screen.getByText('Никого не нашлось')).toBeInTheDocument();
  });

  it('предлагает повторить загрузку подразделений', async () => {
    let fail = true;
    api.get.mockImplementation((url) =>
      fail && url.endsWith('/institutes') ? Promise.reject(new Error('сеть')) : Promise.resolve({ data: answers[url] }));
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить подразделения');
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    expect(await screen.findByRole('checkbox', { name: 'Институт ИТ' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('называет назначенное подразделение вне мест работы', async () => {
    answers['/api/admin/users'] = { items: [{ ...person, directorInstituteIds: [10] }], total: 1 };
    answers['/api/organizations/1/institutes'] = [{ id: 10, name: 'Отделение права' }];
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');

    expect(await screen.findByRole('checkbox', { name: 'Отделение права · Комтехно (нет места работы)' })).toBeChecked();
  });

  it('не показывает служебные адреса', async () => {
    answers['/api/admin/users'] = { items: [{ ...person, email: 'bt-7@users.invalid' }], total: 1 };
    answers['/api/admin/link-requests'] = [{ ...request, candidates: [{ ...request.candidates[0], email: 'bt-31@users.invalid' }] }];
    show(<AdminUsers />);

    expect(await screen.findByText('без почты · Наград: 12')).toBeInTheDocument();
    expect(await screen.findByRole('cell', { name: 'без почты' })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('users.invalid');
  });
});

describe('page «Пользователи»: чужие роли и справочник', () => {
  const other = { ...person, id: 8, fullName: 'Петров Пётр', email: 'p@x.kg', adminOrganizationIds: [] };
  const rowButton = (name) => screen.getByRole('button', { name: `Роли: ${name}`, hidden: true });
  const bodyOf = (id) => ({ isSuperAdmin: false, adminOrganizationIds: id, directorInstituteIds: [], expert: null });

  beforeEach(() => { answers['/api/admin/users'] = { items: [person, other], total: 2 }; });

  it('не переносит отметки одного человека на другого', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: other });
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');
    fireEvent.click(await screen.findByRole('checkbox', { name: 'МУИТ' }));

    fireEvent.click(rowButton('Петров Пётр'));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Петров Пётр');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(put).toHaveBeenCalledWith('/api/admin/users/8/roles', bodyOf([]), { skipOrganization: true });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('и во время сохранения', async () => {
    const finish = [];
    const put = vi.spyOn(api, 'put').mockImplementation(() => new Promise((resolve) => { finish.push(resolve); }));
    show(<AdminUsers />);
    await editRolesOf('Асанов Асан');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    fireEvent.click(rowButton('Петров Пётр'));
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
    await act(async () => finish[0]({ data: person }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Петров Пётр');

    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(put).toHaveBeenLastCalledWith('/api/admin/users/8/roles', bodyOf([]), { skipOrganization: true });
  });

  it('предлагает повторить загрузку организаций', async () => {
    let fail = true;
    api.get.mockImplementation((url) =>
      fail && url === '/api/organizations' ? Promise.reject(new Error('сеть')) : Promise.resolve({ data: answers[url] }));
    show(<AdminUsers />);

    expect(await screen.findByText('Петров Пётр')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить организации');
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Организация'));
    expect(screen.getByRole('option', { name: 'МУИТ' })).toBeInTheDocument();
  });
});

describe('заявки на связь: права кандидата', () => {
  const rights = ['Суперадмин', 'Директор: Институт ИТ, МУИТ'];
  const openWith = async (candidate) => {
    answers['/api/admin/link-requests'] = [{ ...request, candidates: [{ ...request.candidates[0], ...candidate }] }];
    show(<AdminUsers />);
    await screen.findByText('old@x.kg · Наград: 12');
  };

  it('показывает права рядом с кандидатом и предупреждает при связывании', async () => {
    await openWith({ rights });
    expect(screen.getByText('Права: Суперадмин; Директор: Институт ИТ, МУИТ')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Связать' }));

    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Вместе с наградами перейдут права: Суперадмин; Директор: Институт ИТ, МУИТ.');
  });

  it.each([[{ rights: [] }], [{}]])('без прав ничего о них не пишет %j', async (candidate) => {
    await openWith(candidate);
    fireEvent.click(screen.getByRole('button', { name: 'Связать' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/права/i);
  });
});
