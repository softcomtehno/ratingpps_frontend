import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ConfirmButton, Modal } from './ui';

afterEach(cleanup);

describe('ConfirmButton', () => {
  it('не подтверждает вторым нажатием двойного клика, но работает с клавиатуры', () => {
    const onConfirm = vi.fn();
    render(<ConfirmButton label="Создать" confirmLabel="Да" onConfirm={onConfirm} />);
    const button = screen.getByRole('button');

    fireEvent.click(button, { detail: 1 });
    fireEvent.click(button, { detail: 2 });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(button).toHaveTextContent('Да');

    fireEvent.click(button, { detail: 0 }); // Enter или пробел
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('Modal', () => {
  const page = (open, onClose = () => {}) => (
    <>
      <button type="button">под окном</button>
      {open && (
        <Modal title="Окно" onClose={onClose} footer={<button type="button">Последняя</button>}>
          <input aria-label="Поле" />
        </Modal>
      )}
    </>
  );

  it('забирает фокус при открытии и возвращает при закрытии', () => {
    const { rerender } = render(page(false));
    const opener = screen.getByRole('button', { name: 'под окном' });
    opener.focus();

    rerender(page(true));
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement);
    rerender(page(false));
    expect(opener).toHaveFocus();
  });

  it('не выпускает Tab из окна', () => {
    render(page(true));
    const first = screen.getByRole('button', { name: 'Закрыть' });
    const last = screen.getByRole('button', { name: 'Последняя' });

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    screen.getByRole('button', { name: 'под окном' }).focus();
    fireEvent.keyDown(document.activeElement, { key: 'Tab' });
    expect(first).toHaveFocus();
  });

  it('не закрывается вторым нажатием двойного клика по фону', () => {
    const onClose = vi.fn();
    render(page(true, onClose));
    const backdrop = screen.getByRole('dialog').parentElement;

    // false: действие браузера отменено, фокус остаётся в окне
    expect(fireEvent.mouseDown(backdrop, { detail: 2 })).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    expect(fireEvent.mouseDown(backdrop, { detail: 1 })).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fireEvent.mouseDown(screen.getByLabelText('Поле'))).toBe(true);
  });
});
