import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TableScroll from './TableScroll';

afterEach(cleanup);

const size = (el, values) => Object.entries(values).forEach(([key, value]) =>
  Object.defineProperty(el, key, { configurable: true, writable: true, value }));

const show = () => {
  const { container } = render(<TableScroll><table><tbody><tr><td>1</td></tr></tbody></table></TableScroll>);
  return container.querySelector('.rp-table-wrap');
};
const left = () => screen.getByRole('button', { name: 'Прокрутить таблицу влево' });
const right = () => screen.getByRole('button', { name: 'Прокрутить таблицу вправо' });

describe('TableScroll', () => {
  it('shows no arrows while the table fits', () => {
    const wrap = show();
    size(wrap, { scrollWidth: 700, clientWidth: 700, scrollLeft: 0 });
    fireEvent.scroll(wrap);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('scrolls a wide table with arrows, disabled at the ends', () => {
    const wrap = show();
    const scrollBy = vi.fn();
    size(wrap, { scrollWidth: 1500, clientWidth: 700, scrollLeft: 0, scrollBy });
    fireEvent.scroll(wrap);
    expect(left()).toBeDisabled();
    fireEvent.click(right());
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0);

    wrap.scrollLeft = 800;
    fireEvent.scroll(wrap);
    expect(right()).toBeDisabled();
    expect(left()).toBeEnabled();
  });
});
