import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import api from '../services/api';
import { fakeApi } from '../test/fakeApi';
import OAuthSuccess from './OAuthSuccess';

const adapter = api.defaults.adapter;

const me = {
  firstName: 'Тест', lastName: 'Тестов', linked: true, pendingWorkplaces: [],
  teacherOrganizations: [{ organization: { id: 2 }, institute: { id: 20 }, position: { id: 200 }, regular: true }],
};

const server = ({ exchange = [200, { token: 'fresh' }], profile = me } = {}) => fakeApi({
  'post /api/auth/bilimtrack': () => exchange,
  'get /api/me': () => [200, profile],
});

const exchanges = (calls) => calls.filter((c) => c.url === '/api/auth/bilimtrack');

const open = (url) => {
  window.history.replaceState(null, '', url);
  return render(
    <StrictMode>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<p>главная</p>} />
          <Route path="/oauth-success" element={<OAuthSuccess />} />
          <Route path="/private_office" element={<p>кабинет</p>} />
          <Route path="/teacher/step2" element={<p>шаг 2</p>} />
        </Routes>
      </BrowserRouter>
    </StrictMode>
  );
};

const callback = '/oauth-success?code=abc&state=s1';

const refuse = () => { throw new DOMException('blocked', 'SecurityError'); };
const blocked = { getItem: refuse, setItem: refuse, removeItem: refuse };

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem('bilimtrack_state', 's1');
  sessionStorage.setItem('bilimtrack_from', 'com');
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); api.defaults.adapter = adapter; });

describe('return from Bilimtrack', () => {
  it('exchanges the code once in StrictMode and opens the cabinet', async () => {
    const calls = server();

    open(callback);

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
    expect(exchanges(calls)).toHaveLength(1);
    expect(JSON.parse(exchanges(calls)[0].data)).toEqual({ code: 'abc' });
    expect(localStorage.getItem('token')).toBe('fresh');
    expect(sessionStorage.getItem('bilimtrack_state')).toBeNull();
    expect(sessionStorage.getItem('bilimtrack_used_state')).toBe('s1');
  });

  it('removes code and state from the address', async () => {
    server({ exchange: [503, { code: 'bilimtrack_unavailable' }] });

    open(callback);

    await screen.findByRole('alert');
    expect(window.location.pathname).toBe('/oauth-success');
    expect(window.location.search).toBe('');
  });

  it.each([
    ['another state, nobody signed in', 'other', 's1', null],
    ['another state, somebody signed in', 'other', 's1', 'old'],
    ['no stored state, somebody signed in', 's1', null, 'old'],
    ['consumed state but nobody signed in', 'used', null, null],
    ['no state in the address, somebody signed in', '', 's1', 'old'],
  ])('does not send the code: %s', async (_, state, stored, token) => {
    sessionStorage.removeItem('bilimtrack_state');
    if (stored) sessionStorage.setItem('bilimtrack_state', stored);
    sessionStorage.setItem('bilimtrack_used_state', 'used');
    if (token) localStorage.setItem('token', token);
    const calls = server();

    open(`/oauth-success?code=abc&state=${state}`);

    expect(await screen.findByRole('alert')).toHaveTextContent('Ссылка для входа устарела');
    expect(screen.getByRole('button', { name: 'Войти заново' })).toBeInTheDocument();
    expect(screen.queryByText('кабинет')).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
    expect(localStorage.getItem('token')).toBe(token);
  });

  it('shows the same screen after F5, not the current cabinet', async () => {
    localStorage.setItem('token', 'old');
    const calls = server();
    open('/oauth-success?code=abc&state=other');
    await screen.findByRole('alert');
    expect(window.location.search).toBe('?code=abc&state=other');
    cleanup();

    open(window.location.pathname + window.location.search);

    expect(await screen.findByRole('alert')).toHaveTextContent('Ссылка для входа устарела');
    expect(screen.queryByText('кабинет')).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('removes a consumed code from the address', async () => {
    localStorage.setItem('token', 'old');
    sessionStorage.setItem('bilimtrack_used_state', 'used');
    server();
    const replaceState = vi.spyOn(window.history, 'replaceState');

    open('/oauth-success?code=abc&state=used');

    await screen.findByText('кабинет');
    expect(replaceState.mock.calls.some((c) => c[2] === '/oauth-success')).toBe(true);
    replaceState.mockRestore();
  });

  it('asks to allow storage and sends nothing when sessionStorage is blocked', async () => {
    const calls = server();
    vi.stubGlobal('sessionStorage', blocked);

    open(callback);

    expect(await screen.findByRole('alert')).toHaveTextContent('Разрешите хранение данных в браузере');
    expect(calls).toHaveLength(0);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('alert')).toHaveTextContent('Разрешите хранение данных в браузере');
  });

  it('restarts the flow on «Войти заново»', async () => {
    localStorage.setItem('token', 'old');
    open('/oauth-success?code=abc&state=other');
    const again = await screen.findByRole('button', { name: 'Войти заново' });
    const replace = vi.fn();
    vi.stubGlobal('location', { pathname: '/oauth-success', replace });

    fireEvent.click(again);

    const url = new URL(replace.mock.calls[0][0]);
    expect(url.pathname).toBe('/pps-login');
    expect(url.searchParams.get('state')).toBe(sessionStorage.getItem('bilimtrack_state'));
  });

  it('leads a signed-in user to the cabinet when the same code is loaded again', async () => {
    const calls = server();
    open(callback);
    await screen.findByText('кабинет');
    cleanup();

    open(callback);

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
    expect(exchanges(calls)).toHaveLength(1);
    expect(localStorage.getItem('token')).toBe('fresh');
  });

  it('leads a signed-in user to the cabinet after reload without parameters', async () => {
    localStorage.setItem('token', 'old');
    server();

    open('/oauth-success');

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
  });

  it('keeps an existing session when the exchange is rejected, and does not send it', async () => {
    localStorage.setItem('token', 'old');
    localStorage.setItem('organizationId', '2');
    const calls = server({ exchange: [401, { code: 'code_invalid' }] });

    open(callback);

    expect(await screen.findByRole('alert')).toHaveTextContent('Ссылка для входа устарела');
    expect(localStorage.getItem('token')).toBe('old');
    expect(localStorage.getItem('organizationId')).toBe('2');
    expect(sessionStorage.getItem('bilimtrack_used_state')).toBeNull();
    expect(exchanges(calls)[0].headers.Authorization).toBeUndefined();
  });

  it('does not carry the organization of the previous person', async () => {
    localStorage.setItem('token', 'old');
    localStorage.setItem('organizationId', '3');
    const calls = server();

    open(callback);

    await screen.findByText('кабинет');
    const profile = calls.find((c) => c.url === '/api/me');
    expect(profile.headers.Authorization).toBe('Bearer fresh');
    expect(profile.headers['X-Organization-Id']).toBeUndefined();
  });

  it.each([
    ['pending workplaces', { ...me, pendingWorkplaces: [{ organizationId: 3, instituteId: null }] }],
    ['no workplaces', { ...me, teacherOrganizations: [] }],
  ])('leads to step 2 with %s', async (_, profile) => {
    server({ profile });

    open(callback);

    expect(await screen.findByText('шаг 2')).toBeInTheDocument();
  });

  it('treats an older backend without pendingWorkplaces as having none', async () => {
    server({ profile: { ...me, pendingWorkplaces: undefined, linked: undefined } });

    open(callback);

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
  });

  it.each([
    [409, 'link_review', 'Аккаунт на проверке. Администратор свяжет его с вашими наградами'],
    [403, 'not_teacher', 'Вход доступен преподавателям Комтехно, МУИТ и КИТЭ'],
    [503, 'bilimtrack_unavailable', 'Bilimtrack сейчас недоступен'],
    [500, undefined, 'Не удалось войти'],
  ])('explains %i %s', async (status, code, text) => {
    server({ exchange: [status, { code, error: 'x' }] });

    open(callback);

    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('starts the sign-in again on «Повторить»', async () => {
    server({ exchange: [503, { code: 'bilimtrack_unavailable' }] });
    open(callback);
    const retry = await screen.findByRole('button', { name: 'Повторить' });
    const replace = vi.fn();
    vi.stubGlobal('location', { pathname: '/oauth-success', replace });

    fireEvent.click(retry);

    const url = new URL(replace.mock.calls[0][0]);
    expect(url.origin).toBe('https://bilimtrack.com');
    expect(url.searchParams.get('state')).toBe(sessionStorage.getItem('bilimtrack_state'));
  });
});

describe('return from Google', () => {
  it('still accepts the token and forgets the previous organization', async () => {
    localStorage.setItem('organizationId', '3');
    server();

    open('/oauth-success?token=google');

    expect(await screen.findByText('кабинет')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBe('google');
    expect(localStorage.getItem('organizationId')).toBeNull();
  });
});
