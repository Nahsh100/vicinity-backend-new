import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClerkService } from './clerk.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  constructor(
    private clerkService: ClerkService,
    private prisma: PrismaService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      // Verify token with Clerk
      const payload = await this.clerkService.verifyToken(token);

      // Get user from database using Clerk user ID
      let user = await this.prisma.user.findUnique({
        where: { clerkUserId: payload.sub },
      });

      // If user doesn't exist in database, create them automatically
      if (!user) {
        // Fetch user details from Clerk
        const clerkUser = await this.clerkService.getUser(payload.sub);

        // Create user in database
        user = await this.prisma.user.create({
          data: {
            clerkUserId: payload.sub,
            email:
              clerkUser.emailAddresses?.find((e: any) => e.id === clerkUser.primaryEmailAddressId)
                ?.emailAddress || '',
            name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'User',
            phone: clerkUser.phoneNumbers?.[0]?.phoneNumber || null,
            role: (clerkUser.publicMetadata?.role as any) || 'USER',
          },
        });

        console.log(`Auto-created user in database: ${user.email} (${user.clerkUserId})`);
      }

      // Attach user to request
      request.user = user;
      return true;
    } catch (error) {
      console.error('Auth guard error:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
