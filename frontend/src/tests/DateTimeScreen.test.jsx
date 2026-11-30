import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import DateTimeScreen from '../pages/DateTimeScreen';
import * as api from '../services/api';

afterEach(() => {
  vi.restoreAllMocks();
});

const mockBarber = {
  id: 'barber-1',
  name: 'Aziz Master',
  is_working_today: true,
  days_off: [],
  services: [{ id: 'srv-1', name: 'Soch olish', price: 60000, duration_min: 35 }],
};

const mockService = { id: 'srv-1', name: 'Soch olish', price: 60000, duration_min: 35 };

const mockT = {
  select_date_time: 'Vaqt tanlash',
  service_label: 'Xizmat',
  choose_day: 'Kun',
  choose_time: 'Vaqt',
  continue_btn: 'Davom etish',
  slot_available: "Bo'sh",
  slot_booked: 'Band',
};

describe('DateTimeScreen', () => {
  it('renders available, booked, break, and past slots from API and disables non-available ones', async () => {
    vi.spyOn(api, 'getBarberAvailability').mockResolvedValueOnce({
      slots: [
        { time: '09:00', status: 'past' },
        { time: '10:00', status: 'booked' },
        { time: '11:00', status: 'available' },
        { time: '13:00', status: 'break' },
      ],
    });

    render(
      <DateTimeScreen
        barber={mockBarber}
        service={mockService}
        t={mockT}
        lang="uz"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );

    await waitFor(() => expect(screen.getByRole('button', { name: /11:00/ })).toBeInTheDocument());

    expect(screen.getByRole('button', { name: /09:00/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /10:00/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /13:00/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /11:00/ })).not.toBeDisabled();
  });

  it('shows error state and retry button when availability fails', async () => {
    const spy = vi
      .spyOn(api, 'getBarberAvailability')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        slots: [{ time: '12:00', status: 'available' }],
      });

    render(
      <DateTimeScreen
        barber={mockBarber}
        service={mockService}
        t={mockT}
        lang="en"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );

    await waitFor(() => expect(screen.getByText('Network error')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /12:00/ })).toBeInTheDocument());
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
