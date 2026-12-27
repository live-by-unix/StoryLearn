import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LearnPage from '../src/pages/LearnPage.jsx';
import { api } from '../src/lib/api.js';

vi.mock('../src/lib/api.js', () => ({
  api: { generateStory: vi.fn() },
  ApiError: class ApiError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <LearnPage />
    </MemoryRouter>
  );
}

describe('LearnPage', () => {
  it('renders all configuration controls', () => {
    renderPage();
    expect(screen.getByLabelText('Target language')).toBeInTheDocument();
    expect(screen.getByLabelText('CEFR level')).toBeInTheDocument();
    expect(screen.getByLabelText('Genre')).toBeInTheDocument();
    expect(screen.getByLabelText('Story length')).toBeInTheDocument();
    expect(screen.getByLabelText(/Topic/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate story/ })).toBeInTheDocument();
  });

  it('submits the selected configuration', async () => {
    api.generateStory.mockResolvedValue({ story: { id: 's1' } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'B1' }));
    fireEvent.click(screen.getByRole('button', { name: /Fantasy/ }));
    fireEvent.click(screen.getByRole('button', { name: /Long/ }));
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'a dragon' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate story/ }));
    await waitFor(() => {
      expect(api.generateStory).toHaveBeenCalledWith({
        language: 'en', cefr_level: 'B1', genre: 'Fantasy', length: 'long', topic: 'a dragon',
      });
    });
  });

  it('shows an error when generation fails', async () => {
    api.generateStory.mockRejectedValue(new Error('AI provider error'));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Generate story/ }));
    await waitFor(() => expect(screen.getByText('AI provider error')).toBeInTheDocument());
  });
});
