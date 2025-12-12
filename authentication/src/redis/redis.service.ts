import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import Redis from 'ioredis';
import { redisConfig } from '../config/redis.config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;
  private readonly logger = new Logger(RedisService.name);

  onModuleInit() {
    // สร้าง Redis connection
    this.client = new Redis(redisConfig);

    this.client.on('connect', () => {
      this.logger.log('✅ Connected to Redis');
    });

    this.client.on('error', (err) => {
      this.logger.error('❌ Redis connection error:', err);
    });
  }

  async onModuleDestroy() {
    // ปิด connection ตอน shutdown
    await this.client.quit();
  }

  // ========== Basic Operations ==========

  async set(key: string, value: any, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await this.client.setex(key, ttl, serialized); // set with expiration
    } else {
      await this.client.set(key, serialized);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const data = await this.client.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  // ========== Advanced Operations ==========

  async setHash(key: string, data: Record<string, any>): Promise<void> {
    await this.client.hset(key, data);
  }

  async getHash(key: string): Promise<Record<string, string> | null> {
    const data = await this.client.hgetall(key);
    return Object.keys(data).length > 0 ? data : null;
  }

  async increment(key: string): Promise<number> {
    return await this.client.incr(key);
  }

  async expire(key: string, seconds: number): Promise<void> {
    await this.client.expire(key, seconds);
  }
}
