import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../../services/api';
import { chooseOption } from '../../test/chooseOption';
import PrivateOffice from './PrivateOffice';
import DirectorPrivateOffice from '../director/DirectorPrivateOffice';

vi.mock('../../components/NavBar', () => ({ default: () => null }));
vi.mock('../../components/StageNav', () => ({ default: () => null }));
vi.mock('../../components/DirectorStageNav', () => ({ default: () => null }));
const auth = vi.hoisted(() => ({ token: 'token' }));
vi.mock('../../hooks/useAuthToken', () => ({ default: () => auth.token }));
vi.mock('../../hooks/useUserRole', () => ({ default: () => ({ organization: { id: 3, type: 'college' } }) }));

const workplace = (organizationId, organizationName, organizationType, instituteId, instituteName, positionId, positionName) =>
  ({ organizationId, organizationName, organizationType, instituteId, instituteName, positionId, positionName, isRegular: true });

const answers = {
  '/api/teacher/name': [{
    id: 1, firstName: 'Тест', lastName: 'Тестов', middleName: '', email: 't@example.test',
    institutes: [
      workplace(2, 'МУИТ', 'university', 20, 'ИТ', 200, 'Доцент'),
      workplace(3, 'КИТЭ', 'college', 30, 'Дизайн', 300, 'Преподаватель'),
    ],
  }],
  '/api/organizations': [{ id: 2, name: 'МУИТ', type: 'university' }, { id: 3, name: 'КИТЭ', type: 'college' }],
  '/api/organizations/2/institutes': [{ id: 20, name: 'ИТ' }],
  '/api/organizations/2/positions': [{ id: 200, name: 'Доцент' }, { id: 201, name: 'Профессор' }],
  '/api/organizations/3/institutes': [{ id: 30, name: 'Дизайн' }],
  '/api/organizations/3/positions': [{ id: 300, name: 'Преподаватель' }],
};

const optionIn = (trigger, value) => trigger.parentElement.querySelector(`select option[value="${value}"]`);

afterEach(() => { cleanup(); vi.restoreAllMocks(); auth.token = 'token'; });

describe.each([['teacher', PrivateOffice], ['head of a unit', DirectorPrivateOffice]])('profile of a %s', (_, Office) => {
  it('shows and saves the position of each workplace', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: answers[url] }));
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: true });
    render(<MemoryRouter><Office /></MemoryRouter>);

    expect(await screen.findByText(/МУИТ · Доцент/)).toBeInTheDocument();
    expect(screen.getByText(/КИТЭ · Преподаватель/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Редактировать' }));
    const positions = screen.getAllByLabelText(/Должность/);
    await waitFor(() => expect(optionIn(positions[0], '201')).not.toBeNull());
    chooseOption(positions[0], '201');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1].institutes.map((i) => i.positionId)).toEqual([201, 300]);
  });
});

describe('name of an account linked to Bilimtrack', () => {
  const edit = async (me) => {
    vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: url === '/api/me' ? me : answers[url] }));
    render(<MemoryRouter><PrivateOffice /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }));
  };

  it('is read-only and says where to change it', async () => {
    await edit({ linked: true });

    await waitFor(() => expect(screen.getByLabelText(/Фамилия/)).toHaveAttribute('readonly'));
    expect(screen.getByLabelText(/^Имя/)).toHaveAttribute('readonly');
    expect(screen.getByLabelText(/Отчество/)).toHaveAttribute('readonly');
    expect(screen.getByText('Меняется в Bilimtrack')).toBeInTheDocument();
  });

  it('is asked again for another account and forgotten until answered', async () => {
    let me = Promise.resolve({ data: { linked: true } });
    vi.spyOn(api, 'get').mockImplementation((url) => (url === '/api/me' ? me : Promise.resolve({ data: answers[url] })));
    const view = () => <MemoryRouter><PrivateOffice /></MemoryRouter>;
    const { rerender } = render(view());
    fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }));
    await screen.findByText('Меняется в Bilimtrack');

    me = new Promise(() => {});
    auth.token = 'other';
    rerender(view());

    fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }));
    expect(screen.queryByText('Меняется в Bilimtrack')).not.toBeInTheDocument();
  });

  it('stays editable otherwise (also on an older backend)', async () => {
    await edit({});

    expect(screen.getByLabelText(/Фамилия/)).not.toHaveAttribute('readonly');
    expect(screen.queryByText('Меняется в Bilimtrack')).not.toBeInTheDocument();
  });
});
