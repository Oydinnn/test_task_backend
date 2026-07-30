import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job) {
    if (job.name === 'welcome-email') {
      const { email, name } = job.data;

      // Haqiqiy email yuborish o'rniga simulyatsiya
      console.log(`📧 Welcome email yuborildi: ${name} <${email}> ga`);

      this.logger.log(`Welcome email job bajarildi: ${email}`);
    }
  }
}