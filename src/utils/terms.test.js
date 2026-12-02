import { describe, it, expect } from 'vitest';
import { unitTerms } from './terms';

describe('names of units by organization type', () => {
  it('a university has institutes headed by directors', () => {
    const t = unitTerms('university');
    expect(t.Unit).toBe('Институт');
    expect(t.headOfUnit).toBe('Директор института');
    expect(t.headCabinet).toBe('Кабинет директора');
  });

  it('a college has departments headed by зав. отделением', () => {
    const t = unitTerms('college');
    expect(t.Unit).toBe('Отделение');
    expect(t.headOfUnit).toBe('Зав. отделением');
    expect(t.headCabinet).toBe('Кабинет зав. отделением');
    expect(Object.values(t).join(' ')).not.toMatch(/директор|институт/i);
  });

  it('names both while the organization is unknown', () => {
    expect(unitTerms(undefined).Unit).toBe('Институт / отделение');
  });
});
