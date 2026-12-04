import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { notImplemented } from '../../common/errors';
import { AdminGuard } from '../auth/admin.guard';
import { Roles } from '../auth/roles.decorator';

/**
 * Staff back office. Every change to prices, products and assets must write audit_log.
 * `admin` can do everything; `staff` can read the catalogue and manage enquiries.
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  // ---- Vehicles
  @Get('vehicles') listVehicles(@Query() _q: unknown) { throw notImplemented('Admin vehicle list'); }
  @Post('vehicles') @Roles('admin') createVehicle(@Body() _b: unknown) { throw notImplemented('Create vehicle'); }
  @Get('vehicles/:id') getVehicle(@Param('id') _id: string) { throw notImplemented('Admin vehicle'); }
  @Patch('vehicles/:id') @Roles('admin') updateVehicle(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Update vehicle'); }
  @Delete('vehicles/:id') @Roles('admin') archiveVehicle(@Param('id') _id: string) { throw notImplemented('Archive vehicle'); }

  // ---- Products
  @Get('products') listProducts(@Query() _q: unknown) { throw notImplemented('Admin product list'); }
  @Post('products') @Roles('admin') createProduct(@Body() _b: unknown) { throw notImplemented('Create product'); }
  @Get('products/:id') getProduct(@Param('id') _id: string) { throw notImplemented('Admin product'); }
  @Patch('products/:id') @Roles('admin') updateProduct(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Update product'); }
  @Delete('products/:id') @Roles('admin') archiveProduct(@Param('id') _id: string) { throw notImplemented('Archive product'); }
  @Put('products/:id/finishes') @Roles('admin') replaceFinishes(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Replace finishes'); }

  // ---- Paints and 3D assets
  @Get('paints') listPaints() { throw notImplemented('Admin paints'); }
  @Patch('paints/:id') @Roles('admin') updatePaint(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Update paint'); }
  @Get('assets') listAssets() { throw notImplemented('Admin assets'); }
  @Post('assets') @Roles('admin') createAsset(@Body() _b: unknown) { throw notImplemented('Register asset'); }
  @Patch('assets/:id') @Roles('admin') updateAsset(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Update asset'); }

  // ---- Enquiries (export.csv must come before :id)
  @Get('enquiries/export.csv') exportEnquiries() { throw notImplemented('Enquiry CSV export'); }
  @Get('enquiries') listEnquiries(@Query() _q: unknown) { throw notImplemented('Enquiry inbox'); }
  @Get('enquiries/:id') getEnquiry(@Param('id') _id: string) { throw notImplemented('Enquiry detail'); }
  @Patch('enquiries/:id') updateEnquiry(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Update enquiry'); }
  @Post('enquiries/:id/notes') addNote(@Param('id') _id: string, @Body() _b: unknown) { throw notImplemented('Enquiry note'); }

  // ---- Reports
  @Get('stats') stats() { throw notImplemented('Stats'); }
  @Get('ai-usage') aiUsage() { throw notImplemented('AI usage'); }
}
