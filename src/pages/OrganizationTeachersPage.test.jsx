import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../services/api';
import OrganizationTeachersPage from './OrganizationTeachersPage';
import { chooseOption } from '../test/chooseOption';

vi.mock('../components/NavBar', () => ({ default: () => null }));
vi.mock('../hooks/useYears', () => ({
  useYears: () => ({ years: [], selectedYear: { id: 5, name: '2026' }, setSelectedYear: () => {}, loading: false }),
}));

const teacher = (id, name, first, second, total) => ({
  id, name, total, expertPoints: 0,
  awards: [{ stageId: 1, stageTitle: 'Этап 1', teacherPoint: first }, { stageId: 2, stageTitle: 'Этап 2', teacherPoint: second }],
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const open = async () => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { id: 2, name: 'МУИТ' } });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve([teacher(1, 'Анна', 9, 1, 10), teacher(2, 'Борис', 0, 5, 5)]) }));
  render(<MemoryRouter initialEntries={['/organization/2/teachers']}><Routes><Route path="/organization/:id/teachers" element={<OrganizationTeachersPage />} /></Routes></MemoryRouter>);
  await screen.findByText('Анна');
};
const names = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getByRole('link').textContent);

describe('rating of teachers on a phone', () => {
  it('labels stage scores and unfolds them per teacher', async () => {
    await open();
    const row = screen.getAllByRole('row')[1];
    expect(row.querySelector('td[data-label="Этап 1"]')).toHaveAttribute('data-card', 'extra');
    fireEvent.click(within(row).getByRole('button', { name: 'Подробнее' }));
    expect(row).toHaveAttribute('data-open');
    fireEvent.click(within(row).getByRole('button', { name: 'Свернуть' }));
    expect(row).not.toHaveAttribute('data-open');
  });

  it('is sorted from a list, since there is no table header', async () => {
    await open();
    expect(names()).toEqual(['Анна', 'Борис']);
    chooseOption(screen.getByRole('combobox', { name: 'Сортировка' }), '2:desc');
    expect(names()).toEqual(['Борис', 'Анна']);
    chooseOption(screen.getByRole('combobox', { name: 'Сортировка' }), 'total:asc');
    expect(names()).toEqual(['Борис', 'Анна']);
  });
});
