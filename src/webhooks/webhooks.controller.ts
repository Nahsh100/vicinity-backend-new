import {
  Controller,
  Post,
  Body,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { Webhook } from 'svix';
import { ConfigService } from '@nestjs/config';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly configService: ConfigService,
  ) {}

  @Post('clerk')
  async handleClerkWebhook(
    @Body() rawBody: any,
    @Headers('svix-id') svixId: string,
    @Headers('svix-timestamp') svixTimestamp: string,
    @Headers('svix-signature') svixSignature: string,
  ) {
    const webhookSecret = this.configService.get<string>('CLERK_WEBHOOK_SECRET');

    if (!webhookSecret) {
      throw new BadRequestException('Webhook secret not configured');
    }

    // Verify webhook signature
    const wh = new Webhook(webhookSecret);
    let evt: any;

    try {
      evt = wh.verify(JSON.stringify(rawBody), {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature,
      });
    } catch (err) {
      console.error('Error verifying webhook:', err);
      throw new BadRequestException('Invalid signature');
    }

    // Handle different event types
    const eventType = evt.type;

    switch (eventType) {
      case 'user.created':
        await this.webhooksService.handleUserCreated(evt.data);
        break;
      case 'user.updated':
        await this.webhooksService.handleUserUpdated(evt.data);
        break;
      case 'user.deleted':
        await this.webhooksService.handleUserDeleted(evt.data);
        break;
      default:
        console.log(`Unhandled event type: ${eventType}`);
    }

    return { received: true };
  }
}
