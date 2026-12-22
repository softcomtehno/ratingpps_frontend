import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BilimtrackLogin from './BilimtrackLogin';
import Authorization from './home/Authorization';
import { isAuthPage } from '../services/auth';

vi.mock('../components/NavBar', () => ({ default: () => null }));

let replace;

const open = (url) => render(
  <StrictMode>
    <MemoryRouter initialEntries={[url]}><BilimtrackLogin /></MemoryRouter>
  </StrictMode>
);

const target = () => new URL(replace.mock.calls.at(-1)[0]);

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  replace = vi.fn();
  vi.stubGlobal('location', { pathname: '/login/bilimtrack', replace });
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('start of sign-in through Bilimtrack', () => {
  it.each([
    ['/login/bilimtrack?from=kg', 'https://bilimtrack.kg'],
    ['/login/bilimtrack?from=com', 'https://bilimtrack.com'],
    ['/login/bilimtrack', 'https://bilimtrack.kg'],
    ['/login/bilimtrack?from=evil.example', 'https://bilimtrack.kg'],
  ])('%s leads to %s/pps-login with a 43 character state', (url, origin) => {
    open(url);

    expect(target().origin).toBe(origin);
    expect(target().pathname).toBe('/pps-login');
    const state = target().searchParams.get('state');
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(sessionStorage.getItem('bilimtrack_state')).toBe(state);
  });

  it('runs the flow even for somebody already signed in here', () => {
    localStorage.setItem('token', 'old');

    open('/login/bilimtrack');

    expect(replace).toHaveBeenCalled();
  });

  it('prefers VITE_BILIMTRACK_URL over from', () => {
    vi.stubEnv('VITE_BILIMTRACK_URL', 'http://localhost:3000/');

    open('/login/bilimtrack?from=com');

    expect(target().href).toMatch(/^http:\/\/localhost:3000\/pps-login\?state=/);
  });

  it('asks to allow storage and goes nowhere when sessionStorage is blocked', () => {
    const refuse = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.stubGlobal('sessionStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });

    open('/login/bilimtrack');

    expect(screen.getByRole('alert')).toHaveTextContent('Разрешите хранение данных в браузере');
    expect(replace).not.toHaveBeenCalled();
  });

  it('is treated as an auth page', () => {
    expect(isAuthPage('/login/bilimtrack')).toBe(true);
  });
});

describe('sign-in buttons', () => {
  it('offers Bilimtrack first and Google second', () => {
    render(<MemoryRouter><Authorization /></MemoryRouter>);

    const bilimtrack = screen.getByRole('link', { name: 'Войти через Bilimtrack' });
    const google = screen.getByRole('button', { name: 'Войти через Google' });
    expect(bilimtrack).toHaveAttribute('href', '/login/bilimtrack');
    expect(bilimtrack).toHaveClass('rp-btn--primary');
    expect(bilimtrack.compareDocumentPosition(google) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
