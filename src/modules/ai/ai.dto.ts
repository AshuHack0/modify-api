import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';

export class IdentifyDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @IsString({ each: true })
  uploadIds: string[];
}

class VisualizeConfigDto {
  @IsOptional()
  paint?: { id: string; color?: string; finish?: string };

  @IsOptional()
  selections?: Record<string, { productId: string; finishId?: string }>;
}

export class VisualizeDto {
  @IsString()
  uploadId: string;

  @IsString()
  vehicleId: string;

  @ValidateNested() @Type(() => VisualizeConfigDto)
  config: VisualizeConfigDto;
}
