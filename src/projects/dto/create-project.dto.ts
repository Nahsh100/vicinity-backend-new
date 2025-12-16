import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, MaxLength, IsUrl } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'Modern Kitchen Renovation' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ description: 'Rich text description stored as HTML or markdown' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Project image URL (uploads endpoint will return this)' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
  @IsOptional()
  @IsString()
  @IsUrl()
  youtubeUrl?: string;

  @ApiProperty()
  @IsUUID()
  providerId: string;
}
