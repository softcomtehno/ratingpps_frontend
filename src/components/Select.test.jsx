import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import Select from './Select';
import { Modal } from './ui';
import { chooseOption } from '../test/chooseOption';

vi.mock('./NavBar', () => ({ default: () => null }));
afterEach(cleanup);

const many = (n) => Array.from({ length: n }, (_, i) => <option key={i} value={i}>Пункт {i}</option>);
const view = (props = {}, children = many(3)) => (
  <>
    <label htmlFor="s">Поле</label>
    <Select id="s" value="" onChange={() => {}} {...props}>{children}</Select>
  </>
);
const trigger = () => screen.getByRole('combobox', { name: 'Поле' });

describe('Select', () => {
  it('reports the chosen value as a string, with the field name', () => {
    const seen = [];
    render(view({ name: 'org', onChange: (e) => seen.push([e.target.value, e.target.name]) }));
    chooseOption(trigger(), 2);
    expect(seen).toEqual([['2', 'org']]);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('marks the chosen item when the value is a number', () => {
    render(view({ value: 2 }));
    expect(trigger()).toHaveTextContent('Пункт 2');
    fireEvent.click(trigger());
    expect(screen.getByRole('option', { name: 'Пункт 2' })).toHaveAttribute('aria-selected', 'true');
  });

  it('is operated from the keyboard', () => {
    const onChange = vi.fn();
    render(view({ value: 0, onChange }));
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'End' });
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Enter' });
    expect(onChange.mock.calls[0][0].target.value).toBe('2');

    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it('closes on a click elsewhere', () => {
    render(view());
    fireEvent.click(trigger());
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('offers search only for more than 8 items', () => {
    const { rerender } = render(view({}, many(8)));
    fireEvent.click(trigger());
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    rerender(view({}, many(9)));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'пункт 7' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'нет такого' } });
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
  });

  it('keeps an empty required field from being submitted and says which', () => {
    const { container } = render(
      <form>{view({ required: true }, [<option key="" value="">Выберите</option>, <option key="1" value="1">Раз</option>])}</form>
    );
    let valid;
    fireEvent.click(document.body);
    valid = container.querySelector('form').checkValidity();
    expect(valid).toBe(false);
    return screen.findByText('Выберите значение из списка').then(() => {
      expect(trigger()).toHaveAttribute('aria-invalid', 'true');
      chooseOption(trigger(), 1);
    });
  });

  it('does not open when disabled, and closes when it becomes disabled', () => {
    const { rerender } = render(view());
    fireEvent.click(trigger());
    rerender(view({ disabled: true }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.click(trigger());
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows the label of an option that arrived later', () => {
    const { rerender } = render(view({ value: 1 }, []));
    rerender(view({ value: 1 }));
    expect(trigger()).toHaveTextContent('Пункт 1');
  });

  it('lets Escape close the list without closing the dialog around it', () => {
    const onClose = vi.fn();
    render(<Modal title="Окно" onClose={onClose}>{view()}</Modal>);
    fireEvent.click(trigger());
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reads options wrapped in a fragment', () => {
    render(view({}, <><option value="">Нет</option>{many(2)}</>));
    fireEvent.click(trigger());
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });
});
