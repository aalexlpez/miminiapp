import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../App';

afterEach(cleanup);

describe('recipe resizer interface', () => {
  it('keeps focus when pasting and allows keyboard preview, cancellation and confirmation', () => {
    render(<App locale="es" />);
    const source = screen.getByLabelText('Pega los ingredientes');
    source.focus();
    fireEvent.change(source, {
      target: { value: '3 huevos\n200 g de harina\n1,500 g de sal' },
    });
    expect(source).toHaveFocus();
    expect(screen.getByText('Revisar separador')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /3 · Cambiar cantidad huevos/ }),
    );
    const available = screen.getByLabelText('Tengo · huevos');
    expect(available).toHaveFocus();
    fireEvent.change(available, { target: { value: '2' } });
    expect(screen.getByText('×⅔')).toBeInTheDocument();
    fireEvent.change(available, { target: { value: '0' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escribe una cantidad positiva.',
    );
    expect(screen.getByText('×⅔')).toBeInTheDocument();
    fireEvent.keyDown(available, { key: 'Escape' });
    expect(
      screen.getByRole('button', { name: /3 · Cambiar cantidad huevos/ }),
    ).toHaveFocus();
    expect(screen.getByText('×1')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /3 · Cambiar cantidad huevos/ }),
    );
    fireEvent.change(screen.getByLabelText('Tengo · huevos'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar cantidad' }));
    expect(screen.getByText('Según 2 huevos')).toBeInTheDocument();
    fireEvent.change(source, {
      target: { value: '4 huevos\n200 g de harina' },
    });
    expect(screen.getByText(/Se ha quitado la referencia/)).toBeInTheDocument();
    expect(screen.getByText('×1')).toBeInTheDocument();
  });

  it('retains the confirmed English result on invalid input and restores the example after undo', () => {
    render(<App locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Try an example' }));
    const target = screen.getByLabelText('Servings I want');
    fireEvent.change(target, { target: { value: '11' } });
    expect(screen.getByText('×2¾')).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(
      within(list).getByRole('button', { name: /3 7\/16.*cups milk/ }),
    ).toBeInTheDocument();
    fireEvent.change(target, { target: { value: '100' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a whole number from 1 to 99.',
    );
    expect(screen.getByText('×2¾')).toBeInTheDocument();
    fireEvent.change(target, { target: { value: '11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('×2¾')).toBeInTheDocument();
  });
});
