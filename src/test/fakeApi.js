import { AxiosError } from 'axios';
import api from '../services/api';

// Подменяет только транспорт: перехватчики api остаются настоящими.
// handlers: { 'post /api/x': (config) => [status, data] }
export function fakeApi(handlers) {
  const calls = [];
  api.defaults.adapter = async (config) => {
    calls.push(config);
    const handler = handlers[`${config.method} ${config.url}`];
    const [status, data] = handler ? handler(config) : [200, []];
    const response = { status, data, headers: {}, config };
    if (status < 400) return response;
    throw new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response);
  };
  return calls;
}
