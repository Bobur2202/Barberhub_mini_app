import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ConfirmScreen from '../pages/ConfirmScreen';
import * as api from '../services/api';

const mockBarber = { id: 'barber-1', name: 'Aziz Master', avatar: '', phone: '+998901234567' };
const mockService = { id: 'srv-1', name: 'Soch olish', price: 60000 };
const mockDateTime = {
  day: { dateStr: '2026-12-01', full: '1-Dekabr, Sesh' },
  time: '11:00',
  totalPrice: 60000,
};

const mockT = {
  confirmation_title: 'Tasdiqlash',
  summary_card: 'Xulosa',
  service_label: 'Xizmat',
  barber_label: 'Usta',
  date_time_label: 'Sana va vaqt',
  total_price: 'Jami',
  your_name: 'Ismingiz',
  your_phone: 'Telefon',
  confirm_booking_btn: 'Tasdiqlash',
  booking_success_title: 'Muvaffaqiyatli',
  booking_success_desc: 'Saqlandi',
  back_to_catalog: 'Katalogga',
};

describe('ConfirmScreen', () => {
  it('validates phone format and handles 409 conflict without showing success modal', async () => {
    vi.spyOn(api, 'createAppointment').mockRejectedValueOnce(new api.ApiError(409, 'Conflict'));

    render(
      <ConfirmScreen
        barber={mockBarber}
        service={mockService}
        dateTime={mockDateTime}
        t={mockT}
        lang="en"
        onBack={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    const nameInput = screen.getByPlaceholderText(/Azizbek|Ism/i);
    const phoneInput = screen.getByPlaceholderText(/\+998/i);
    const submitBtn = screen.getByRole('button', { name: /Tasdiqlash/i });

    // Invalid phone keeps submit disabled
    fireEvent.change(nameInput, { target: { value: 'Ali' } });
    fireEvent.change(phoneInput, { target: { value: '+99890' } });
    expect(submitBtn).toBeDisabled();

    // Valid phone enables submit
    fireEvent.change(phoneInput, { target: { value: '+998 90 123 45 67' } });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() =>
      expect(
        screen.getByText(/This slot was just booked or is no longer available/i)
      ).toBeInTheDocument()
    );
    expect(screen.queryByText('Muvaffaqiyatli')).not.toBeInTheDocument();
  });
});
