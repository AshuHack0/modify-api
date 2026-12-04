import { BodyType, Slot } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PageQuery } from '../../common/pagination';

export class VehicleListQuery extends PageQuery {
  @IsOptional() @IsString()
  brand?: string;

  @IsOptional() @IsEnum(BodyType)
  body?: BodyType;
}

export class ProductListQuery extends PageQuery {
  @IsOptional() @IsString()
  category?: string;

  @IsOptional() @IsEnum(Slot)
  slot?: Slot;

  /** When given, each product carries `support` for this vehicle's 3D body. */
  @IsOptional() @IsString()
  vehicleId?: string;
}
