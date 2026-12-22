// Вход через Bilimtrack: уводим человека туда со случайным state, а по
// возвращении меняем одноразовый код на токен рейтинга.
import api from './api';
import { getToken, setToken } from './auth';
import { setOrganizationId } from './organization';
import { cabinetPath } from './profile';

const STATE_KEY = 'bilimtrack_state';
const FROM_KEY = 'bilimtrack_from';
const USED_STATE_KEY = 'bilimtrack_used_state';

const ERRORS = {
  401: 'Ссылка для входа устарела. Начните вход заново.',
  403: 'Вход доступен преподавателям Комтехно, МУИТ и КИТЭ.',
  409: 'Аккаунт на проверке. Администратор свяжет его с вашими наградами.',
  503: 'Bilimtrack сейчас недоступен. Попробуйте ещё раз чуть позже.',
};

const baseUrl = (from) => (
  import.meta.env.VITE_BILIMTRACK_URL || (from === 'com' ? 'https://bilimtrack.com' : 'https://bilimtrack.kg')
).replace(/\/+$/, '');

// Хранилище может быть запрещено в браузере: тогда state не проверить и вход
// не продолжаем.
function storage(action) {
  try {
    return action(window.sessionStorage);
  } catch {
    throw new Error('Разрешите хранение данных в браузере');
  }
}

// Одноразовый код не должен оставаться в адресе и истории.
const hideCallbackParams = () => window.history.replaceState(window.history.state, '', window.location.pathname);

function randomState() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function startBilimtrackLogin(from) {
  const state = randomState();
  storage((s) => {
    s.setItem(STATE_KEY, state);
    s.setItem(FROM_KEY, from === 'com' ? 'com' : 'kg');
  });
  // replace: кнопка «Назад» не должна снова запускать вход.
  window.location.replace(`${baseUrl(from)}/pps-login?state=${state}`);
}

export const restartBilimtrackLogin = () => startBilimtrackLogin(storage((s) => s.getItem(FROM_KEY)));

async function exchange(code, state) {
  // Повторная загрузка или «Назад» после удачного входа: ошибка не нужна.
  if (state && state === storage((s) => s.getItem(USED_STATE_KEY)) && getToken()) {
    hideCallbackParams();
    return '/private_office';
  }

  const expected = storage((s) => {
    const value = s.getItem(STATE_KEY);
    s.removeItem(STATE_KEY);
    return value;
  });

  // Чужая ссылка: не пускаем в кабинет и вошедшего, на общем компьютере
  // это был бы кабинет предыдущего человека.
  if (!state || state !== expected) {
    throw Object.assign(new Error('Ссылка для входа устарела'), { restart: true });
  }

  // Параметры убираем только отсюда: на экране отказа они остаются, чтобы F5
  // не привёл в кабинет текущего аккаунта.
  hideCallbackParams();

  let token;
  try {
    // anonymous: прежний токен не отправляется, а отказ не разлогинивает.
    ({ data: { token } } = await api.post('/api/auth/bilimtrack', { code }, { anonymous: true }));
  } catch (err) {
    throw new Error(ERRORS[err.response?.status] ?? 'Не удалось войти. Попробуйте ещё раз.');
  }

  try {
    sessionStorage.setItem(USED_STATE_KEY, state);
  } catch {
    // state уже проверен; без отметки повторная загрузка покажет «устарела»
  }
  // Мог войти другой человек: выбор организации прежнего не переносим.
  setOrganizationId(null);
  setToken(token);

  try {
    const { data } = await api.get('/api/me');
    return cabinetPath(data);
  } catch {
    throw new Error('Не удалось загрузить профиль. Попробуйте ещё раз.');
  }
}

let pending = null;

// Возвращает путь, куда вести человека. Пока обмен идёт, повторный вызов с тем
// же кодом (StrictMode) получает тот же результат, а не второй запрос.
export function finishBilimtrackLogin(code, state) {
  if (pending?.code !== code) {
    const promise = exchange(code, state).finally(() => { pending = null; });
    pending = { code, promise };
  }
  return pending.promise;
}
