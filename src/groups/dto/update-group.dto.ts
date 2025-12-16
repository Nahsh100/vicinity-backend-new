import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateGroupDto } from './create-group.dto';

// Omit organizationId from updates (can't change organization)
export class UpdateGroupDto extends PartialType(
  OmitType(CreateGroupDto, ['organizationId'] as const),
) {}
