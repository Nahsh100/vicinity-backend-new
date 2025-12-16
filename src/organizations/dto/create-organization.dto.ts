import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Sample Church' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'A local community church' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://example.com/org-logo.png' })
  @IsOptional()
  @IsString()
  image?: string;
}
