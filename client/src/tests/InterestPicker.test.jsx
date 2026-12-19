import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import InterestPicker from '../components/InterestPicker';

describe('InterestPicker', () => {
  test('allows toggling interests and disables unselected chips at max limit', () => {
    const onChange = vi.fn();
    const initial = ['coffee', 'food', 'nature', 'art', 'books', 'movies', 'board_games', 'sports'];

    render(<InterestPicker selected={initial} onChange={onChange} max={8} />);

    expect(screen.getByText('8 of 8 selected')).toBeInTheDocument();

    // Unselected chip ("Arcade") should be disabled at max=8
    const arcadeBtn = screen.getByRole('button', { name: 'Arcade' });
    expect(arcadeBtn).toBeDisabled();

    // Selected chip ("Coffee & cafes") stays enabled and toggles off cleanly
    const coffeeBtn = screen.getByRole('button', { name: 'Coffee & cafes' });
    expect(coffeeBtn).toBeEnabled();
    fireEvent.click(coffeeBtn);
    expect(onChange).toHaveBeenCalledWith(initial.filter((k) => k !== 'coffee'));
  });
});
