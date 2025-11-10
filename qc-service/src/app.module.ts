import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { BookingModule } from './booking/booking.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [BookingModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
