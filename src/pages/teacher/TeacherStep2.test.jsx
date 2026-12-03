import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../../services/api';
import { chooseOption } from '../../test/chooseOption';
import TeacherStep2 from './TeacherStep2';

vi.mock('../../components/NavBar', () => ({ default: () => null }));

const answers = {
  '/api/organizations': [{ id: 2, name: 'МУИТ', type: 'university' }, { id: 3, name: 'КИТЭ', type: 'college' }],
  '/api/organizations/2/institutes': [{ id: 20, name: 'ИТ' }],
  '/api/organizations/2/positions': [{ id: 200, name: 'Доцент' }],
  '/api/organizations/3/institutes': [{ id: 30, name: 'Дизайн' }],
  '/api/organizations/3/positions': [{ id: 300, name: 'Преподаватель' }],
};

const optionIn = (trigger, value) => trigger.parentElement.querySelector(`select option[value="${value}"]`);

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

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

    fireEvent.change(screen.getByLabelText(/Фамилия/), { target: { value: 'Тестов' } });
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
