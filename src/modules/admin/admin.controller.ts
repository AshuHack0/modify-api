import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { notImplemented } from '../../common/errors';
import { AdminGuard, AdminRequest } from '../auth/admin.guard';
import { Roles } from '../auth/roles.decorator';
import { EnquiryListQuery, NoteDto, UpdateEnquiryDto, UpdatePaintDto, UpdateProductDto, UpdateVehicleDto } from './admin.dto';
import { AdminService } from './admin.service';

/**
 * Staff back office. Every change to prices, products and assets must write audit_log.
 * `admin` can do everything; `staff` can read the catalogue and manage enquiries.
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  // ---- Vehicles
  @Get('vehicles') listVehicles() { return this.admin.vehicles(); }
  @Patch('vehicles/:id') @Roles('admin')
  updateVehicle(@Param('id') id: string, @Body() dto: UpdateVehicleDto, @Req() req: AdminRequest) {
    return this.admin.updateVehicle(id, dto, req.user.id);
  }
  @Post('vehicles') @Roles('admin') createVehicle() { throw notImplemented('Create vehicle'); }
  @Get('vehicles/:id') getVehicle() { throw notImplemented('Admin vehicle'); }
  @Delete('vehicles/:id') @Roles('admin') archiveVehicle() { throw notImplemented('Archive vehicle'); }

  // ---- Products
  @Get('products') listProducts() { return this.admin.products(); }
  @Patch('products/:id') @Roles('admin')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto, @Req() req: AdminRequest) {
    return this.admin.updateProduct(id, dto, req.user.id);
  }
  @Post('products') @Roles('admin') createProduct() { throw notImplemented('Create product'); }
  @Get('products/:id') getProduct() { throw notImplemented('Admin product'); }
  @Delete('products/:id') @Roles('admin') archiveProduct() { throw notImplemented('Archive product'); }
  @Put('products/:id/finishes') @Roles('admin') replaceFinishes() { throw notImplemented('Replace finishes'); }

  // ---- Paints and 3D assets
  @Get('paints') listPaints() { return this.admin.paints(); }
  @Patch('paints/:id') @Roles('admin')
  updatePaint(@Param('id') id: string, @Body() dto: UpdatePaintDto, @Req() req: AdminRequest) {
    return this.admin.updatePaint(id, dto, req.user.id);
  }
  @Get('assets') listAssets() { throw notImplemented('Admin assets'); }
  @Post('assets') @Roles('admin') createAsset() { throw notImplemented('Register asset'); }
  @Patch('assets/:id') @Roles('admin') updateAsset() { throw notImplemented('Update asset'); }

  // ---- Enquiries (export.csv must come before :id)
  @Get('enquiries/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="enquiries.csv"')
  exportEnquiries(@Query() q: EnquiryListQuery) { return this.admin.exportEnquiries(q); }
  @Get('enquiries') listEnquiries(@Query() q: EnquiryListQuery) { return this.admin.enquiries(q); }
  @Get('enquiries/:id') getEnquiry(@Param('id') id: string) { return this.admin.enquiry(id); }
  @Patch('enquiries/:id')
  updateEnquiry(@Param('id') id: string, @Body() dto: UpdateEnquiryDto, @Req() req: AdminRequest) {
    return this.admin.updateEnquiry(id, dto, req.user.id);
  }
  @Post('enquiries/:id/notes')
  addNote(@Param('id') id: string, @Body() dto: NoteDto, @Req() req: AdminRequest) {
    return this.admin.addNote(id, dto.body, req.user.id);
  }

  // ---- Team and reports
  @Get('team') team() { return this.admin.team(); }
  @Get('stats') stats() { return this.admin.stats(); }
  @Get('ai-usage') aiUsage() { throw notImplemented('AI usage'); }
}
