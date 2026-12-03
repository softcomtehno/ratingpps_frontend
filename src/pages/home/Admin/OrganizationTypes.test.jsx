import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../../../services/api';
import { chooseOption } from '../../../test/chooseOption';
import AdminOrganization from './AdminOrganization';
import AdminPositions from './AdminPositions';
import AdminOrgInstitutesPage from './AdminOrgInstitutesPage';
import AdminDirectors from './AdminDirectors';
import DirectorStageNav from '../../../components/DirectorStageNav';

vi.mock('../../../components/NavBar', () => ({ default: () => null }));
vi.mock('../../../hooks/useAuthToken', () => ({ default: () => 'token' }));
const session = vi.hoisted(() => ({ value: {} }));
vi.mock('../../../hooks/useUserRole', () => ({ default: () => session.value }));

const college = { id: 3, name: 'КИТЭ', type: 'college' };
let answers;

beforeEach(() => {
  session.value = { organization: college, isSuperAdmin: false };
  answers = {
    '/api/organizations': [college],
    '/api/organizations/3': college,
    '/api/rating/organization/3/institutes': { institutes: [] },
    '/api/admin/positions': [{ id: 1, name: 'Доцент', organizationId: 3, organizationName: 'КИТЭ' }],
    '/api/director': [],
    '/api/institute/': [],
    '/api/teacher/': [],
  };
  vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: answers[url] }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const show = (element, path = '/', route = '/') =>
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>);

describe('administration of a college', () => {
  it('lets the type of an organization be chosen', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
    show(<AdminOrganization />);

    fireEvent.click(await screen.findByRole('button', { name: 'Изменить' }));
    expect(screen.getByLabelText(/Тип/)).toHaveAttribute('value', 'college');
    chooseOption(screen.getByLabelText(/Тип/), 'university');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1].get('type')).toBe('university');
  });

  it('says whose positions are being edited', async () => {
    show(<AdminPositions />);

    expect(await screen.findByText('Доцент')).toBeInTheDocument();
    expect(screen.getByText(/Должности организации «КИТЭ»/)).toBeInTheDocument();
  });

  it('asks a super admin to pick an organization before adding a position', async () => {
    session.value = { organization: null, isSuperAdmin: true };
    show(<AdminPositions />);

    expect(await screen.findByText(/КИТЭ · Без сокращения/)).toBeInTheDocument();
    expect(screen.getByText(/выберите организацию в верхнем меню/i)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Название должности')).not.toBeInTheDocument();
  });

  it('calls its units departments', async () => {
    show(<AdminOrgInstitutesPage />, '/admin/organization/3/institutes', '/admin/organization/:id/institutes');

    expect(await screen.findByRole('button', { name: '+ Добавить отделение' })).toBeInTheDocument();
    expect(screen.getByText('Отделений пока нет')).toBeInTheDocument();
  });

  it('calls their heads зав. отделением', async () => {
    show(<AdminDirectors />);

    expect(await screen.findByRole('button', { name: '+ Назначить зав. отделением' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/директор|институт/i);
  });

  it('names the sections of the head’s office accordingly', () => {
    show(<DirectorStageNav />);

    expect(screen.getByRole('button', { name: 'Моё отделение' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Награды отделения' })).toBeInTheDocument();
  });
});
