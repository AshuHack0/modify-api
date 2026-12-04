import { PreferredContact } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean, IsEmail, IsEnum, IsIn, IsObject, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested,
} from 'class-validator';
import { ConfigurationDto } from '../pricing/pricing.dto';

export class CreateEnquiryDto {
  @IsString() @Length(2, 80)
  name: string;

  @IsOptional() @IsEmail()
  email?: string;

  /** E.164, e.g. +919812345678 */
  @IsOptional() @Matches(/^\+[1-9]\d{7,14}$/, { message: 'phone must be in E.164 format, e.g. +919812345678' })
  phone?: string;

  @IsOptional() @IsString() @MaxLength(80)
  city?: string;

  @IsOptional() @IsEnum(PreferredContact)
  preferredContact?: PreferredContact;

  @IsOptional() @IsString() @MaxLength(2000)
  message?: string;

  @IsOptional() @IsString() @MaxLength(12)
  buildShareCode?: string;

  @IsOptional() @ValidateNested() @Type(() => ConfigurationDto)
  build?: ConfigurationDto;

  @IsBoolean()
  consentMarketing: boolean;

  @IsIn(['configurator', 'identify', 'visualize'])
  source: string;

  @IsOptional() @IsObject()
  utm?: Record<string, string>;

  /** Honeypot: real visitors never fill it. */
  @IsOptional() @IsString()
  website?: string;
}
