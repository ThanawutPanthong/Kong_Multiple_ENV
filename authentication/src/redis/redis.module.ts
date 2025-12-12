import { Module, Global } from '@nestjs/common';
import { RedisService } from './redis.service';

@Global() // ทำให้ใช้ได้ทุก module โดยไม่ต้อง import
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
