import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { notImplemented } from '../../common/errors';
import { AdminGuard } from './admin.guard';
import { LoginDto, RefreshDto } from './auth.dto';

/**
 * TODO(auth): argon2id password check, 15-min access JWT, rotated 7-day refresh token stored
 * as a hash in refresh_token, 5 login tries per 15 min per IP and per account.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  @Post('login') @HttpCode(200)
  login(@Body() _dto: LoginDto) {
    throw notImplemented('Admin sign-in');
  }

  @Post('refresh') @HttpCode(200)
  refresh(@Body() _dto: RefreshDto) {
    throw notImplemented('Token refresh');
  }

  @Post('logout') @HttpCode(204)
  logout(@Body() _dto: RefreshDto) {
    throw notImplemented('Sign out');
  }

  @Get('me') @UseGuards(AdminGuard) @ApiBearerAuth()
  me() {
    throw notImplemented('Current user');
  }
}
