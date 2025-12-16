import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateProjectDto } from './create-project.dto';

// ProviderId cannot be changed once project is created
export class UpdateProjectDto extends PartialType(
  OmitType(CreateProjectDto, ['providerId'] as const),
) {}
