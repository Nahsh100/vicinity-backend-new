import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, IsArray, IsEnum } from 'class-validator';
import { PriceType, ServiceKind } from '@prisma/client';

export class CreateServiceDto {
  @ApiProperty({ example: 'Pipe Repair' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Fix leaking pipes and water damage' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '150' })
  @IsOptional()
  @IsString()
  price?: string;

  @ApiPropertyOptional({ example: 'FIXED', enum: PriceType })
  @IsOptional()
  @IsEnum(PriceType)
  priceType?: PriceType;

  @ApiPropertyOptional({ example: 'https://example.com/service-image.jpg' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ example: ['plumbing', 'emergency', 'repair'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ example: 'SERVICE', enum: ServiceKind, description: 'Whether this entry is a service or a product' })
  @IsOptional()
  @IsEnum(ServiceKind)
  kind?: ServiceKind;

  @ApiProperty()
  @IsUUID()
  providerId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}
