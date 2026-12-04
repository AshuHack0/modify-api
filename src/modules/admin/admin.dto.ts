import { EnquiryStatus, PublishStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { PageQuery } from '../../common/pagination';

const MAX_INR = 100_000_000;
/** Optional in the body, but `null` is rejected. */
const IfPresent = () => ValidateIf((_o, v) => v !== undefined);

export class EnquiryListQuery extends PageQuery {
  @IsOptional() @IsEnum(EnquiryStatus)
  status?: EnquiryStatus;

  @IsOptional() @IsString() @MaxLength(80)
  q?: string;
}

export class UpdateEnquiryDto {
  @IfPresent() @IsEnum(EnquiryStatus)
  status?: EnquiryStatus;

  /** `null` unassigns. */
  @IsOptional() @IsUUID()
  assignedToId?: string | null;
}

export class NoteDto {
  @IsString() @Length(1, 2000)
  body: string;
}

export class UpdateVehicleDto {
  @IfPresent() @IsString() @Length(1, 80)
  model?: string;

  @IfPresent() @IsInt() @Min(0) @Max(MAX_INR)
  basePrice?: number;

  @IfPresent() @IsEnum(PublishStatus)
  status?: PublishStatus;
}

export class UpdateProductDto {
  @IfPresent() @IsString() @Length(1, 120)
  name?: string;

  @IfPresent() @IsString() @MaxLength(1000)
  description?: string;

  @IfPresent() @IsInt() @Min(0) @Max(MAX_INR)
  price?: number;

  @IfPresent() @IsEnum(PublishStatus)
  status?: PublishStatus;
}

export class UpdatePaintDto {
  @IfPresent() @IsString() @Length(1, 80)
  name?: string;

  @IfPresent() @IsInt() @Min(0) @Max(MAX_INR)
  price?: number;
}
