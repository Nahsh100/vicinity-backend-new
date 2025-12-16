import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateReviewDto } from './create-review.dto';

// Omit providerId from updates (can't change provider)
export class UpdateReviewDto extends PartialType(
  OmitType(CreateReviewDto, ['providerId'] as const),
) {}
