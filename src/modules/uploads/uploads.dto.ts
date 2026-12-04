import { UploadKind } from '@prisma/client';
import { IsEnum, IsIn, IsInt, Max, Min } from 'class-validator';

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export class CreateUploadDto {
  @IsEnum(UploadKind)
  kind: UploadKind;

  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  mediaType: string;

  @IsInt() @Min(1) @Max(MAX_PHOTO_BYTES)
  sizeBytes: number;
}
