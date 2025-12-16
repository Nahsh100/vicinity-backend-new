import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: "Men's Fellowship" })
  @IsString()
  name: string;

  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiPropertyOptional({ example: 'A group for men in the church' })
  @IsOptional()
  @IsString()
  description?: string;
}
