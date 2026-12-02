import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../../src/App';

describe('TrustPause User Interface & Interactions', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders TrustPause brand title, hero section, and informational sections', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /TrustPause/i, level: 1 })).toBeInTheDocument();
    expect(screen.getAllByText(/Pause\. Understand\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: /About TrustPause/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /How It Works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Privacy & Limitations/i })).toBeInTheDocument();
  });

  it('renders the 4 primary intent options plus Not Sure and supports arrow-key navigation', () => {
    render(<App />);
    const receiveRadio = screen.getByRole('radio', { name: /Receive Money/i });
    const sendRadio = screen.getByRole('radio', { name: /Send Money/i });
    expect(receiveRadio).toBeInTheDocument();
    expect(sendRadio).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Verify Information/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Share Access/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Not Sure \/ Other/i })).toBeInTheDocument();

    receiveRadio.focus();
    fireEvent.keyDown(receiveRadio, { key: 'ArrowRight' });
    expect(sendRadio).toHaveAttribute('aria-checked', 'true');
  });

  it('populates and analyzes Demo 2 (OTP Disclosure) on one click', () => {
    render(<App />);

    const demo2Button = screen.getByRole('button', { name: /Demo 2: OTP Disclosure/i });
    fireEvent.click(demo2Button);

    expect(screen.getByText('CRITICAL WARNING')).toBeInTheDocument();
    expect(screen.getByText(/Request to Disclose OTP/i)).toBeInTheDocument();
  });

  it('does not claim safety for Demo 5 (Legitimate Notification)', () => {
    render(<App />);

    const demo5Button = screen.getByRole('button', { name: /Demo 5: Possibly Legitimate Notification/i });
    fireEvent.click(demo5Button);

    expect(screen.getByText('LOW RISK INDICATORS')).toBeInTheDocument();
    expect(screen.queryByText(/100% Safe/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/cannot verify sender identity/i).length).toBeGreaterThanOrEqual(1);
  });

  it('clears message, shows validation error on empty submit, and never persists to localStorage', () => {
    render(<App />);

    const clearButton = screen.getByRole('button', { name: /Clear message input/i });
    fireEvent.click(clearButton);

    const textarea = screen.getByPlaceholderText(/Paste SMS, WhatsApp text/i) as HTMLTextAreaElement;
    expect(textarea.value).toBe('');
    expect(screen.getByText(/Ready to Analyse/i)).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);

    const analyzeBtn = screen.getByRole('button', { name: /Analyse message for intent mismatch/i });
    fireEvent.click(analyzeBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Please paste or type a message/i);
  });

  it('displays privacy reminder and masks OTPs in evidence snippets and exported reports', () => {
    render(<App />);

    const textarea = screen.getByPlaceholderText(/Paste SMS, WhatsApp text/i);
    fireEvent.change(textarea, {
      target: { value: 'Your OTP is 987654. Please share the OTP immediately.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyse message for intent mismatch/i }));

    expect(screen.getByText(/Privacy Protection Active:/i)).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /Export or Print Analysis Report/i }));
    const exportPreview = screen.getByLabelText(/Exported Markdown Security Report/i) as HTMLTextAreaElement;
    expect(exportPreview.value).not.toContain('987654');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens and closes header modals with Escape key', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Learn how TrustPause works/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
