import { fireEvent, screen } from '@testing-library/react';

// Открывает выпадающий список и нажимает пункт с нужным значением.
export function chooseOption(trigger, value) {
  fireEvent.click(trigger);
  const option = screen.getByRole('listbox').querySelector(`[data-value="${value}"]`);
  if (!option) throw new Error(`Нет пункта со значением ${value}`);
  fireEvent.click(option);
}
