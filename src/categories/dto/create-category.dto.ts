import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Plumbing' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: '🔧' })
  @IsOptional()
  @IsString()
  icon?: string;
}
