import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';

export class UpdateLocationDto {
  @ApiProperty({ description: 'Latitude in decimal degrees', example: -15.416 })
  @IsNumber()
  latitude: number;

  @ApiProperty({ description: 'Longitude in decimal degrees', example: 28.283 })
  @IsNumber()
  longitude: number;
}
