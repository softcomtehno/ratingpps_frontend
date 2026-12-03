import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach } from 'vitest';
import AwardsPage from './AwardsPage';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../components/NavBar', () => ({ default: () => null }));
vi.mock('../../components/StageNav', () => ({ default: () => null }));

const stages = [{
  stageId: 1,
  stageName: 'Личные достижения',
  titles: [{
    titleId: 10,
    titleName: 'Ученая степень',
    subtitles: [{ subtitleId: 100, subtitleName: 'Доктор наук' }, { subtitleId: 101, subtitleName: 'Phd' }],
  }],
}];

async function open(data = { stages, isWorkplace: true }) {
  api.get.mockResolvedValue({ data });
  render(
    <MemoryRouter initialEntries={['/awards/1']}>
      <Routes><Route path="/awards/:stageId" element={<AwardsPage />} /></Routes>
    </MemoryRouter>
  );
  if (data.stages.length) fireEvent.click(await screen.findByRole('button', { name: 'Ученая степень' }));
}

const sendButtons = () => screen.getAllByRole('button', { name: 'Отправить' });
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('AwardsPage', () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(cleanup);

  it('has a send button for every input and none below the form', async () => {
    await open();
    expect(sendButtons()).toHaveLength(2);
  });

  it('sends only the row whose button was pressed and keeps the other draft', async () => {
    api.post.mockResolvedValue({ data: true });
    await open();
    type('Доктор наук', ' https://a.example ');
    type('Phd', 'https://b.example');
    fireEvent.click(sendButtons()[0]);

    expect(await screen.findByText('Отправлено')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/api/teacher/answer', { subtitleId: 100, link: 'https://a.example' });
    expect(screen.getByLabelText('Доктор наук')).toHaveValue('');
    expect(screen.getByLabelText('Phd')).toHaveValue('https://b.example');
  });

  it('keeps the link and shows the reason when saving fails', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Год заблокирован.' } } });
    await open();
    type('Phd', 'https://b.example');
    fireEvent.click(sendButtons()[1]);

    expect(await screen.findByText('Год заблокирован.')).toBeInTheDocument();
    expect(screen.getByLabelText('Phd')).toHaveValue('https://b.example');
  });

  it('explains why there are no awards where the teacher does not work', async () => {
    await open({ stages: [], isWorkplace: false });
    expect(await screen.findByText(/не работаете в этой организации/)).toBeInTheDocument();
  });
});
