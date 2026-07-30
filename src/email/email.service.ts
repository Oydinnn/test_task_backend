import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class EmailService {
  constructor(@InjectQueue('email') private emailQueue: Queue) {}

  async sendWelcomeEmail(customerEmail: string, customerName: string) {
    await this.emailQueue.add('welcome-email', {
      email: customerEmail,
      name: customerName,
    });
  }
}