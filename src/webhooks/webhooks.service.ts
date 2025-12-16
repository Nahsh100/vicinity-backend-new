import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private prisma: PrismaService) {}

  async handleUserCreated(data: any) {
    this.logger.log(`Creating user from Clerk: ${data.id}`);

    try {
      // Extract role from public metadata, default to USER
      const role = (data.public_metadata?.role as UserRole) || UserRole.USER;

      const user = await this.prisma.user.create({
        data: {
          clerkUserId: data.id,
          email: data.email_addresses[0]?.email_address || '',
          name: `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User',
          phone: data.phone_numbers[0]?.phone_number || null,
          role: role,
        },
      });

      this.logger.log(`User created successfully: ${user.id}`);
      return user;
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`);
      throw error;
    }
  }

  async handleUserUpdated(data: any) {
    this.logger.log(`Updating user from Clerk: ${data.id}`);

    try {
      // Extract role from public metadata if present
      const updateData: any = {
        email: data.email_addresses[0]?.email_address,
        name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
        phone: data.phone_numbers[0]?.phone_number || null,
      };

      // Update role if it exists in metadata
      if (data.public_metadata?.role) {
        updateData.role = data.public_metadata.role as UserRole;
      }

      const user = await this.prisma.user.update({
        where: { clerkUserId: data.id },
        data: updateData,
      });

      this.logger.log(`User updated successfully: ${user.id}`);
      return user;
    } catch (error) {
      this.logger.error(`Error updating user: ${error.message}`);
      throw error;
    }
  }

  async handleUserDeleted(data: any) {
    this.logger.log(`Deleting user from Clerk: ${data.id}`);

    try {
      await this.prisma.user.delete({
        where: { clerkUserId: data.id },
      });

      this.logger.log(`User deleted successfully`);
    } catch (error) {
      this.logger.error(`Error deleting user: ${error.message}`);
      throw error;
    }
  }
}
