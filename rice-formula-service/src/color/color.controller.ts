import { Controller, Get } from '@nestjs/common';
import { ColorService } from './color.service';

@Controller('color')
export class ColorController {
  constructor(private readonly colorService: ColorService) {}

  @Get()
  color() {
    console.log('Color endpoint hit');
    return this.colorService.getColor();
  }
}
