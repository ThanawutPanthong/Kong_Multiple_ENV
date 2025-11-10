import { Injectable } from '@nestjs/common';

@Injectable()
export class BookingService {
  getBookingDetails() {
    return { booking_id: 1, booking_status: 'confirmed' };
  }
}
