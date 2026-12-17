import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the metronome controls', () => {
    render(<App />);
    expect(screen.getByText('BPM')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
  });

  it('hides the shortcut legend with ? and offers a way back', () => {
    render(<App />);
    const legend = () =>
      screen.queryByRole('list', { name: 'Keyboard shortcuts' });
    expect(legend()).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: '?', shiftKey: true });
    expect(legend()).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Shortcuts' }));
    expect(legend()).toBeInTheDocument();
  });

  it('keeps the legend hidden on the next visit', () => {
    const { unmount } = render(<App />);
    fireEvent.keyDown(document.body, { key: '?', shiftKey: true });
    unmount();

    render(<App />);
    expect(
      screen.queryByRole('list', { name: 'Keyboard shortcuts' })
    ).not.toBeInTheDocument();
  });

  // The <h1> is invisible, so nothing about the UI would look wrong if it were
  // dropped — but the document would lose its only top-level heading.
  it('renders exactly one h1 naming the app', () => {
    render(<App />);
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/online metronome/i);
  });
});
