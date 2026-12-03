import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../services/api';
import { chooseOption } from '../test/chooseOption';
import OrganizationPositionsPage from './OrganizationPositionsPage';
import OrganizationPage from './OrganizationPage';

vi.mock('../components/NavBar', () => ({ default: () => null }));
vi.mock('../hooks/useYears', () => ({
  useYears: () => ({ years: [], selectedYear: { id: 5, name: '2026' }, setSelectedYear: () => {}, loading: false }),
}));

const answers = {
  '/api/organizations/3': { id: 3, name: 'КИТЭ', type: 'college' },
  '/api/organizations/3/positions': [{ id: 1, name: 'Доцент' }, { id: 2, name: 'Преподаватель' }],
  '/api/rating/organization/3/positions/1/teachers': {
    teachers: [{ teacherId: 7, fullName: 'Первый Доцент', institute: 'Дизайн', points: 40 }],
  },
  '/api/rating/organization/3/positions/2/teachers': {
    teachers: [{ teacherId: 8, fullName: 'Другой Преподаватель', institute: 'Экономика', points: 12 }],
  },
};

const open = (path, route, element) => {
  const get = vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve({ data: answers[url] }));
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path={route} element={element} /></Routes>
    </MemoryRouter>
  );
  return get;
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('rating by positions', () => {
  it('shows the first position of the organization and switches to another', async () => {
    const get = open('/organization/3/positions-rating', '/organization/:id/positions-rating', <OrganizationPositionsPage />);

    expect(await screen.findByText('Первый Доцент')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Отделение' })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/rating/organization/3/positions/1/teachers', { params: { yearId: 5 } });

    chooseOption(screen.getByLabelText('Должность'), '2');

    expect(await screen.findByText('Другой Преподаватель')).toBeInTheDocument();
    expect(screen.queryByText('Первый Доцент')).not.toBeInTheDocument();
  });

  it('is offered on the organization page, with departments named as such', async () => {
    open('/organization/3', '/organization/:id', <OrganizationPage />);

    expect(await screen.findByRole('link', { name: /Рейтинг по должностям/ })).toHaveAttribute('href', '/organization/3/positions-rating');
    expect(screen.getByRole('link', { name: /Рейтинг отделений/ })).toBeInTheDocument();
  });
});
