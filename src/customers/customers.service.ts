import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { Prisma } from '@prisma/client';
import { REDIS_CLIENT } from '../redis/redis.module';
import Redis from 'ioredis';
import { EmailService } from 'src/email/email.service';

@Injectable()
export class CustomersService {
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redis: Redis,
    private emailService: EmailService,
  ) {}

  private getCacheKey(query: QueryCustomerDto) {
    const { page = 1, limit = 10, search = '' } = query;
    return `customers:page=${page}:limit=${limit}:search=${search}`;
  }

  async create(dto: CreateCustomerDto) {
    if (dto.email) {
      const existingEmail = await this.prisma.customer.findUnique({
        where: { email: dto.email },
      });

      if (existingEmail) {
        throw new ConflictException('Bu email bilan customer allaqachon mavjud');
      }
    }

    if (dto.phone) {
      const existingPhone = await this.prisma.customer.findUnique({
        where: { phone: dto.phone },
      });

      if (existingPhone) {
        throw new ConflictException('Bu telefon raqami bilan customer allaqachon mavjud');
      }
    }

    const customer = await this.prisma.customer.create({ data: dto });
    await this.clearCache();

    // Welcome email job'ni queue'ga qo'shamiz (agar email berilgan bo'lsa)
    if (customer.email) {
      await this.emailService.sendWelcomeEmail(customer.email, customer.fullName);
    }

    return customer;
  }

  async findAll(query: QueryCustomerDto) {
    const cacheKey = this.getCacheKey(query);

    // Avval cache'dan tekshiramiz
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const { page = 1, limit = 10, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerWhereInput = {
      deletedAt: null,
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customer.count({ where }),
    ]);

    const result = {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    // Natijani 60 soniyaga cache qilamiz
    await this.redis.set(cacheKey, JSON.stringify(result), 'EX', 60);

    return result;
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, deletedAt: null },
    });

    if (!customer) {
      throw new NotFoundException('Customer topilmadi');
    }

    return customer;
  }

  async update(id: string, dto: UpdateCustomerDto) {
    await this.findOne(id);

    const customer = await this.prisma.customer.update({
      where: { id },
      data: dto,
    });

    await this.clearCache();
    return customer;
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.customer.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.clearCache();
    return { message: 'Customer muvaffaqiyatli o\'chirildi' };
  }

  private async clearCache() {
    const keys = await this.redis.keys('customers:*');
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}