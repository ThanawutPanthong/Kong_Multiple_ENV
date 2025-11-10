import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { jwtConstants } from './constants';
import { ConfigService } from '../config/config.service';
import { Request } from 'express';

interface DecodedToken {
  username: string;
  sub: number;
  type?: string;
}

interface LoginData {
  username: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async signIn(
    username: string,
    pass: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    refresh_expires_in: number;
    token_type: string;
    issued_at: string;
  }> {
    const user = await this.usersService.findOne(username);
    if (!user || user.password !== pass) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, username: user.username };
    const issuedAt = new Date();

    // Calculate expiration times in seconds
    const accessTokenExpiresIn = 15 * 60; // 15 minutes in seconds
    const refreshTokenExpiresIn = 7 * 24 * 60 * 60; // 7 days in seconds

    // Generate access token with expiration
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: jwtConstants.secret,
      expiresIn: jwtConstants.accessTokenExpiration,
    });

    // Generate refresh token with different secret and longer expiration
    const refreshToken = await this.jwtService.signAsync(
      { ...payload, type: 'refresh' },
      {
        secret: jwtConstants.refreshSecret,
        expiresIn: jwtConstants.refreshTokenExpiration,
      },
    );

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: accessTokenExpiresIn,
      refresh_expires_in: refreshTokenExpiresIn,
      token_type: 'Bearer',
      issued_at: issuedAt.toISOString(),
    };
  }

  async refreshToken(refreshToken: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    refresh_expires_in: number;
    token_type: string;
    issued_at: string;
  }> {
    try {
      // Verify refresh token
      const decodedToken = await this.jwtService.verifyAsync<DecodedToken>(
        refreshToken,
        {
          secret: jwtConstants.refreshSecret,
        },
      );

      // Check if it's a refresh token and user still exists
      if (decodedToken.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const user = await this.usersService.findById(decodedToken.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new tokens
      const payload = { sub: user.id, username: user.username };
      const issuedAt = new Date();

      // Calculate expiration times in seconds
      const accessTokenExpiresIn = 15 * 60; // 15 minutes in seconds
      const refreshTokenExpiresIn = 7 * 24 * 60 * 60; // 7 days in seconds

      // Generate new access token
      const newAccessToken = await this.jwtService.signAsync(payload, {
        secret: jwtConstants.secret,
        expiresIn: jwtConstants.accessTokenExpiration,
      });

      // Generate new refresh token
      const newRefreshToken = await this.jwtService.signAsync(
        { ...payload, type: 'refresh' },
        {
          secret: jwtConstants.refreshSecret,
          expiresIn: jwtConstants.refreshTokenExpiration,
        },
      );

      return {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
        expires_in: accessTokenExpiresIn,
        refresh_expires_in: refreshTokenExpiresIn,
        token_type: 'Bearer',
        issued_at: issuedAt.toISOString(),
      };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async validateUser(req: Request, body: LoginData) {
    // Get original request information from Kong headers
    const originalPath = (req.headers['x-original-path'] as string) || req.path;
    const originalMethod =
      (req.headers['x-original-method'] as string) || req.method;
    const serviceName = req.headers['x-service-name'] as string;
    const originalUri = req.headers['x-original-uri'] as string;

    console.log(
      `Validating request: ${originalMethod} ${originalPath} for service: ${serviceName}`,
    );
    console.log('Request body received:', body);

    const env = process.env.NODE_ENV;

    let path_slice = originalPath;

    if (env !== 'prd') {
      path_slice = '/' + path_slice.split('/').slice(2).join('/');
    }

    // Check if path should bypass authentication
    if (this.configService.isPathBypassed(path_slice, originalMethod)) {
      console.log(
        `Path ${originalMethod} ${path_slice} is bypassed, processing internally`,
      );

      return { id: '', username: '' };
    }

    // Regular authentication required
    const tokenExist = req.headers?.authorization;
    if (!tokenExist) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const decodedToken: DecodedToken =
        await this.jwtService.verifyAsync<DecodedToken>(
          tokenExist.split(' ')[1],
          {
            secret: jwtConstants.secret,
          },
        );

      const checkUserExist = await this.usersService.findById(decodedToken.sub);
      if (checkUserExist) {
        // Log access information
        console.log(`User ${checkUserExist.username} accessing:`, {
          originalPath,
          originalMethod,
          serviceName,
          originalUri,
          timestamp: new Date().toISOString(),
        });

        return {
          id: checkUserExist.id,
          username: checkUserExist.username,
          email: checkUserExist.email,
          accessInfo: {
            originalPath,
            originalMethod,
            serviceName,
            originalUri,
          },
        };
      } else {
        throw new UnauthorizedException('User not found');
      }
    } catch (error) {
      const errorMessage =
        error && typeof error === 'object' && 'message' in error
          ? (error as { message?: string }).message
          : String(error);
      console.error('Token validation error:', errorMessage);
      throw new UnauthorizedException('Invalid token');
    }
  }

  getUser() {
    return 'get user detail';
  }
}
