import { Request } from 'express';
import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  Req,
  Get,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignInRequestDTO } from './dto/signIn-request.dto';
import { RefreshTokenRequestDTO } from './dto/refresh-token-request.dto';
import { ConfigService } from 'src/config/config.service';

interface LoginData {
  username: string;
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  signIn(@Body() signInDto: SignInRequestDTO) {
    return this.authService.signIn(signInDto.username, signInDto.password);
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refreshToken(@Body() refreshTokenDto: RefreshTokenRequestDTO) {
    return this.authService.refreshToken(refreshTokenDto.refresh_token);
  }

  // เปลี่ยนจาก GET เป็น POST เพื่อรับ body ได้
  @HttpCode(HttpStatus.OK)
  @Post('validate')
  async validate(@Req() req: Request, @Body() body: LoginData) {
    const result = await this.authService.validateUser(req, body);

    return {
      ...result,
      validatedAt: new Date().toISOString(),
    };
  }

  @HttpCode(HttpStatus.OK)
  @Get('dataUser')
  getUserdata() {
    return this.authService.getUser();
  }

  // New endpoint to show bypass configuration
  @HttpCode(HttpStatus.OK)
  @Get('bypass-config')
  getBypassConfig() {
    return {
      bypassPaths: this.configService.getBypassPaths(),
      timestamp: new Date().toISOString(),
    };
  }

  // New endpoint to reload bypass configuration
  @HttpCode(HttpStatus.OK)
  @Post('reload-config')
  reloadConfig() {
    this.configService.reloadConfig();
    return {
      message: 'Configuration reloaded successfully',
      bypassPaths: this.configService.getBypassPaths(),
      timestamp: new Date().toISOString(),
    };
  }

  // Health check endpoint
  @HttpCode(HttpStatus.OK)
  @Get('/health')
  healthCheck() {
    return {
      status: 'healthy',
      service: 'authentication-service',
      timestamp: new Date().toISOString(),
    };
  }
}
