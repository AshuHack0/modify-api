import { Type } from 'class-transformer';
import { IsIn, IsInt, IsObject, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

export class PaintChoiceDto {
  @IsString() @MaxLength(40)
  id: string;

  /** Hex colour, only for id = custom. */
  @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/)
  color?: string;

  @IsOptional() @IsIn(['gloss', 'metallic', 'satin', 'matte'])
  finish?: string;
}

export interface SelectionInput {
  productId: string;
  finishId?: string;
}

/** A full configuration: what POST /quotes, POST /builds and enquiries accept. */
export class ConfigurationDto {
  @IsString() @MaxLength(60)
  vehicleId: string;

  @IsOptional() @IsString() @MaxLength(20)
  generation?: string;

  @IsOptional() @IsInt()
  year?: number;

  @ValidateNested() @Type(() => PaintChoiceDto)
  paint: PaintChoiceDto;

  /** `{ [slot]: { productId, finishId? } }`; checked in PricingService. */
  @IsObject()
  selections: Record<string, SelectionInput>;
}
