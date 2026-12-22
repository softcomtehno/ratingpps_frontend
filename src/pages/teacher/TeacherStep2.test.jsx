import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import api from '../../services/api';
import { chooseOption } from '../../test/chooseOption';
import TeacherStep2 from './TeacherStep2';
import { fakeApi } from '../../test/fakeApi';
import { setToken } from '../../services/auth';

vi.mock('../../components/NavBar', () => ({ default: () => null }));

const answers = {
  '/api/me': { teacherOrganizations: [] },
  '/api/organizations': [{ id: 2, name: 'МУИТ', type: 'university' }, { id: 3, name: 'КИТЭ', type: 'college' }],
  '/api/organizations/2/institutes': [{ id: 20, name: 'ИТ' }],
  '/api/organizations/2/positions': [{ id: 200, name: 'Доцент' }],
  '/api/organizations/3/institutes': [{ id: 30, name: 'Дизайн' }],
  '/api/organizations/3/positions': [{ id: 300, name: 'Преподаватель' }],
};

const optionIn = (trigger, value) => trigger.parentElement.querySelector(`select option[value="${value}"]`);

const adapter = api.defaults.adapter;

beforeEach(() => localStorage.setItem('token', 'mine'));
afterEach(() => { cleanup(); vi.restoreAllMocks(); api.defaults.adapter = adapter; localStorage.clear(); });

const choose = async (label, value) => {
  const select = screen.getByLabelText(label);
  await waitFor(() => expect(optionIn(select, value)).not.toBeNull());
  chooseOption(select, value);
};

describe('first profile filling', () => {
  it('takes a position for every workplace from that organization', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: answers[url] }));
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: {} });
    render(<MemoryRouter><TeacherStep2 /></MemoryRouter>);

    fireEvent.change(await screen.findByLabelText(/Фамилия/), { target: { value: 'Тестов' } });
    fireEvent.change(screen.getByLabelText(/^Имя/), { target: { value: 'Тест' } });
    fireEvent.click(screen.getByRole('button', { name: /Добавить место работы/ }));

    const [first, second] = screen.getAllByLabelText(/Учреждение/);
    await waitFor(() => expect(optionIn(first, '2')).not.toBeNull());
    chooseOption(first, '2');
    chooseOption(second, '3');

    expect(screen.getByLabelText(/^Институт/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Отделение/)).toBeInTheDocument();

    await choose(/^Институт/, '20');
    await choose(/^Отделение/, '30');
    const positions = screen.getAllByLabelText(/Должность/);
    expect(positions).toHaveLength(2);
    await waitFor(() => expect(optionIn(positions[1], '300')).not.toBeNull());
    expect(optionIn(positions[1], '200')).toBeNull();
    chooseOption(positions[0], '200');
    chooseOption(positions[1], '300');

    fireEvent.click(screen.getByRole('button', { name: /Сохранить и продолжить/ }));

    await waitFor(() => expect(put).toHaveBeenCalled());
    expect(put.mock.calls[0][1].workplaces.map((w) => [w.organizationId, w.positionId])).toEqual([[2, 200], [3, 300]]);
  });
});

describe('profile of somebody who came from Bilimtrack', () => {
  const me = {
    firstName: 'Тест', lastName: 'Тестов', middleName: null, linked: true,
    teacherOrganizations: [{ organization: { id: 2 }, institute: { id: 20 }, position: { id: 200 }, regular: true }],
    pendingWorkplaces: [{ organizationId: 3, instituteId: 30 }],
  };

  const open = (profile) => {
    vi.spyOn(api, 'get').mockImplementation((url) => (
      profile instanceof Error && url === '/api/me'
        ? Promise.reject(profile)
        : Promise.resolve({ data: url === '/api/me' ? profile : answers[url] })
    ));
    render(
      <MemoryRouter initialEntries={['/teacher/step2']}>
        <Routes>
          <Route path="/teacher/step2" element={<TeacherStep2 />} />
          <Route path="/private_office" element={<p>кабинет</p>} />
        </Routes>
      </MemoryRouter>
    );
  };

  const save = () => screen.getByRole('button', { name: /Сохранить и продолжить/ });

  it('prefills the name, old and new workplaces and sends them all', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: {} });
    open(me);

    expect(await screen.findByLabelText(/Фамилия/)).toHaveValue('Тестов');
    expect(screen.getByLabelText(/^Имя/)).toHaveValue('Тест');
    expect(screen.getAllByLabelText(/Учреждение/)).toHaveLength(2);
    const positions = screen.getAllByLabelText(/Должность/);
    await waitFor(() => expect(optionIn(positions[1], '300')).not.toBeNull());
    chooseOption(positions[1], '300');
    fireEvent.click(save());

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
    expect(put.mock.calls[0][1]).toEqual({
      firstName: 'Тест', lastName: 'Тестов', middleName: '',
      workplaces: [
        { organizationId: 2, instituteId: 20, positionId: 200, regular: true },
        { organizationId: 3, instituteId: 30, positionId: 300, regular: true },
      ],
    });
  });

  it('keeps the name of a linked account read-only', async () => {
    open(me);

    expect(await screen.findByLabelText(/Фамилия/)).toHaveAttribute('readonly');
    expect(screen.getByLabelText(/^Имя/)).toHaveAttribute('readonly');
    expect(screen.getByLabelText(/Отчество/)).toHaveAttribute('readonly');
    expect(screen.getByText('Меняется в Bilimtrack')).toBeInTheDocument();
  });

  it('lets an unlinked account edit the name (older backend)', async () => {
    open({ ...me, linked: undefined, pendingWorkplaces: undefined });

    expect(await screen.findByLabelText(/Фамилия/)).not.toHaveAttribute('readonly');
    expect(screen.queryByText('Меняется в Bilimtrack')).not.toBeInTheDocument();
    expect(screen.getAllByLabelText(/Учреждение/)).toHaveLength(1);
  });

  it('offers «Позже» to somebody who already has a workplace', async () => {
    open(me);

    fireEvent.click(await screen.findByRole('button', { name: 'Позже' }));

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
  });

  it('requires the step without any workplace', async () => {
    open({ ...me, teacherOrganizations: [] });

    await screen.findByLabelText(/Фамилия/);
    expect(screen.queryByRole('button', { name: 'Позже' })).not.toBeInTheDocument();
    expect(screen.getAllByLabelText(/Учреждение/)).toHaveLength(1);
  });

  it('does not offer saving when the profile could not be loaded, so nothing gets erased', async () => {
    open(new Error('network'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить профиль');
    expect(screen.queryByRole('button', { name: /Сохранить/ })).not.toBeInTheDocument();
  });
});

describe('profile when something goes wrong', () => {
  const workplace = (organizationId, instituteId, regular) => ({
    organization: { id: organizationId }, institute: { id: instituteId }, position: { id: organizationId * 100 }, regular,
  });
  const me = {
    firstName: 'Тест', lastName: 'Тестов', teacherOrganizations: [workplace(2, 20, false)],
  };

  const server = (overrides = {}) => fakeApi({
    'get /api/me': () => [200, me],
    'put /api/me/registration-step2': () => [200, {}],
    ...Object.fromEntries(Object.entries(answers).filter(([url]) => url !== '/api/me').map(([url, data]) => [`get ${url}`, () => [200, data]])),
    ...overrides,
  });

  const open = () => render(
    <MemoryRouter initialEntries={['/teacher/step2']}>
      <Routes>
        <Route path="/teacher/step2" element={<TeacherStep2 />} />
        <Route path="/private_office" element={<p>кабинет</p>} />
        <Route path="/Authorization" element={<p>авторизация</p>} />
      </Routes>
    </MemoryRouter>
  );

  const save = () => fireEvent.click(screen.getByRole('button', { name: /Сохранить и продолжить/ }));
  const sent = (calls) => JSON.parse(calls.find((c) => c.method === 'put').data);

  it('sends a workplace back intact when its lists fail to load, and says so', async () => {
    const calls = server({
      'get /api/organizations/2/institutes': () => [500, {}],
      'get /api/organizations/2/positions': () => [500, {}],
    });
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить список подразделений: МУИТ');
    save();

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
    expect(sent(calls).workplaces).toEqual([{ organizationId: 2, instituteId: 20, positionId: 200, regular: false }]);
  });

  it('keeps the lists of other organizations when one fails', async () => {
    server({
      'get /api/me': () => [200, { ...me, teacherOrganizations: [workplace(2, 20, true), workplace(3, 30, false)] }],
      'get /api/organizations/3/institutes': () => [500, {}],
    });
    open();

    await screen.findByRole('alert');
    const unit = screen.getByLabelText(/^Институт/);
    await waitFor(() => expect(optionIn(unit, '20')).not.toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent('КИТЭ');
    expect(screen.getByRole('alert')).not.toHaveTextContent('МУИТ');
  });

  it('starts over with the profile of the new account when the token changes', async () => {
    let current = me;
    const calls = server({ 'get /api/me': () => [200, current] });
    open();
    expect(await screen.findByLabelText(/Фамилия/)).toHaveValue('Тестов');

    current = { firstName: 'Другой', lastName: 'Человек', teacherOrganizations: [workplace(3, 30, true)] };
    act(() => setToken('theirs'));

    await waitFor(() => expect(screen.getByLabelText(/Фамилия/)).toHaveValue('Человек'));
    expect(screen.getAllByLabelText(/Учреждение/)).toHaveLength(1);
    save();
    await screen.findByText('кабинет');
    expect(sent(calls).workplaces).toEqual([{ organizationId: 3, instituteId: 30, positionId: 300, regular: true }]);
  });

  it.each([
    ['the session has expired', 'mine'],
    ['nobody is signed in', null],
  ])('leads to /Authorization when %s', async (_, token) => {
    if (!token) localStorage.clear();
    server({ 'get /api/me': () => [401, {}] });

    open();

    expect(await screen.findByText('авторизация')).toBeInTheDocument();
  });
});
