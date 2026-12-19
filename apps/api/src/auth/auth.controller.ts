import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/env';
import { AuthService } from './auth.service';
import {
  clearAccessTokenCookie,
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE,
  setAccessTokenCookie,
  setRefreshTokenCookie,
} from './cookie';
import { LoginDto } from './dto';
import { Public } from './public.decorator';

type CookieRequest = Request & { cookies?: Record<string, string> };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: string }> {
    const tokens = await this.auth.signIn(dto.identifier, dto.password);
    setAccessTokenCookie(response, this.config, tokens.accessToken);
    setRefreshTokenCookie(response, this.config, tokens.refreshToken);
    return { status: 'signed-in' };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: string }> {
    try {
      const tokens = await this.auth.refresh(request.cookies?.[REFRESH_TOKEN_COOKIE]);
      setAccessTokenCookie(response, this.config, tokens.accessToken);
      setRefreshTokenCookie(response, this.config, tokens.refreshToken);
      return { status: 'refreshed' };
    } catch (error) {
      clearAccessTokenCookie(response, this.config);
      clearRefreshTokenCookie(response, this.config);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: string }> {
    await this.auth.revokeRefreshToken(request.cookies?.[REFRESH_TOKEN_COOKIE]);
    clearAccessTokenCookie(response, this.config);
    clearRefreshTokenCookie(response, this.config);
    return { status: 'signed-out' };
  }
}
