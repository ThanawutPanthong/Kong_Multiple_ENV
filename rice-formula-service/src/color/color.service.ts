import { Injectable } from '@nestjs/common';

@Injectable()
export class ColorService {
  getColor() {
    return { color_id: 1, color_name: 'Red' };
  }
}
