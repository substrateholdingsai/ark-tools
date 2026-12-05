import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl';

describe('SegmentedControl', () => {
  it('actualiza aria-pressed y comunica el valor seleccionado', () => {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState('a');
      return (
        <>
          <label htmlFor="first">Etiqueta del campo</label>
          <SegmentedControl
            label="Opciones"
            value={value}
            onChange={(next) => {
              onChange(next);
              setValue(next);
            }}
            options={[
              { value: 'a', label: 'Uno', id: 'first' },
              { value: 'b', label: 'Dos' },
            ]}
          />
        </>
      );
    }

    render(<Example />);
    expect(screen.getByRole('group', { name: 'Opciones' })).toBeInTheDocument();
    const first = screen.getByRole('button', { name: 'Uno' });
    const second = screen.getByRole('button', { name: 'Dos' });
    expect(first).toHaveAttribute('aria-pressed', 'true');
    expect(second).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(second);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(second).toHaveAttribute('aria-pressed', 'true');
  });
});
