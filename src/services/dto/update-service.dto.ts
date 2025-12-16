import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateServiceDto } from './create-service.dto';

// Omit providerId from updates (can't change provider)
export class UpdateServiceDto extends PartialType(
  OmitType(CreateServiceDto, ['providerId'] as const),
) {}
