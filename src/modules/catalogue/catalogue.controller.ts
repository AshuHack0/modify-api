import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ProductListQuery, VehicleListQuery } from './catalogue.dto';
import { CatalogueService } from './catalogue.service';

const CACHE = 'public, max-age=300, stale-while-revalidate=3600';

@ApiTags('catalogue')
@Controller()
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get('brands') @Header('Cache-Control', CACHE)
  brands() {
    return this.catalogue.brands();
  }

  @Get('vehicles') @Header('Cache-Control', CACHE)
  vehicles(@Query() q: VehicleListQuery) {
    return this.catalogue.vehicles(q);
  }

  @Get('vehicles/:vehicleId') @Header('Cache-Control', CACHE)
  vehicle(@Param('vehicleId') id: string) {
    return this.catalogue.vehicle(id);
  }

  @Get('vehicles/:vehicleId/compatibility') @Header('Cache-Control', CACHE)
  compatibility(@Param('vehicleId') id: string) {
    return this.catalogue.compatibility(id);
  }

  @Get('categories') @Header('Cache-Control', CACHE)
  categories() {
    return this.catalogue.categories();
  }

  @Get('products') @Header('Cache-Control', CACHE)
  products(@Query() q: ProductListQuery) {
    return this.catalogue.products(q);
  }

  @Get('products/:productId') @Header('Cache-Control', CACHE)
  product(@Param('productId') id: string) {
    return this.catalogue.product(id);
  }

  @Get('paints') @Header('Cache-Control', CACHE)
  paints() {
    return this.catalogue.paints();
  }
}
