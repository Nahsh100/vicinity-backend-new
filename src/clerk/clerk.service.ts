import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClerkClient } from '@clerk/clerk-sdk-node';
import type { User as ClerkUser } from '@clerk/clerk-sdk-node';

@Injectable()
export class ClerkService {
  private clerkClient;

  constructor(private configService: ConfigService) {
    const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
    this.clerkClient = createClerkClient({ secretKey });
  }

  async verifyToken(token: string) {
    try {
      const payload = await this.clerkClient.verifyToken(token);
      return payload;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  async getUser(userId: string): Promise<ClerkUser> {
    return await this.clerkClient.users.getUser(userId);
  }

  async updateUserMetadata(userId: string, metadata: any) {
    return await this.clerkClient.users.updateUserMetadata(userId, {
      publicMetadata: metadata,
    });
  }

  async deleteUser(userId: string) {
    return await this.clerkClient.users.deleteUser(userId);
  }
}
