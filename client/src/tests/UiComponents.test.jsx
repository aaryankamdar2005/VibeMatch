import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorState, Modal } from '../components/ui';

describe('Shared UI components', () => {
  test('ErrorState renders message and calls onRetry when Retry is clicked', () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Could not load your events"
        message="Can't reach the server. Check your connection and try again."
        onRetry={onRetry}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('Modal closes on Escape key press', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen title="Create event" onClose={onClose}>
        <button type="button">Inner action</button>
      </Modal>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
