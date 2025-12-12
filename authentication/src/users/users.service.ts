// authentication/src/users/users.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class UsersService {
  private readonly CACHE_TTL = 3600; // 1 hour
  private readonly CACHE_PREFIX = 'user:';

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private redisService: RedisService, // เพิ่ม Redis Service
  ) {}

  async findOne(username: string): Promise<User | undefined> {
    const user = await this.usersRepository.findOne({ where: { username } });
    return user || undefined;
  }

  async findById(id: number): Promise<User | undefined> {
    const user = await this.usersRepository.findOne({ where: { id } });
    return user || undefined;
  }

  async createUser(
    username: string,
    password: string,
    email?: string,
  ): Promise<User> {
    const newUser = this.usersRepository.create({
      username,
      password,
      email,
    });
    return this.usersRepository.save(newUser);
  }

  async findByEmail(email: string): Promise<User | null> {
    // 1. ลองหาใน Cache ก่อน
    const cacheKey = `${this.CACHE_PREFIX}email:${email}`;
    const cached = await this.redisService.get<User>(cacheKey);

    if (cached) {
      console.log('✅ Cache HIT:', email);
      return cached;
    }

    // 2. Cache Miss → Query จาก Database
    console.log('❌ Cache MISS:', email);
    const user = await this.usersRepository.findOne({
      where: { email },
    });

    // 3. เก็บใน Cache สำหรับครั้งถัดไป
    if (user) {
      await this.redisService.set(cacheKey, user, this.CACHE_TTL);
    }

    return user;
  }

  async findByIds(id: string): Promise<User | null> {
    const cacheKey = `${this.CACHE_PREFIX}id:${id}`;
    const cached = await this.redisService.get<User>(cacheKey);

    if (cached) {
      console.log('✅ Cache HIT:', id);
      return cached;
    }

    console.log('❌ Cache MISS:', id);
    const user = await this.usersRepository.findOne({
      where: { id: Number(id) },
    });

    if (user) {
      await this.redisService.set(cacheKey, user, this.CACHE_TTL);
    }

    return user;
  }

  // เมื่อ update user ต้อง invalidate cache
  async update(id: string, updateData: Partial<User>): Promise<User> {
    const user = await this.usersRepository.save({
      id: Number(id),
      ...updateData,
    });

    // Clear cache
    await this.redisService.del(`${this.CACHE_PREFIX}id:${id}`);
    await this.redisService.del(`${this.CACHE_PREFIX}email:${user.email}`);

    return user;
  }
}
