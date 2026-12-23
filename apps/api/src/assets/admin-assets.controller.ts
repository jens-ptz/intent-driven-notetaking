import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { RequireRoles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AssetsService } from './assets.service';

/**
 * Lets an administrator run the Asset clean-up now instead of waiting for the
 * hourly timer. It grants no access to anyone's files.
 */
@Controller('admin/assets')
@UseGuards(RolesGuard)
@RequireRoles(Role.ADMIN)
export class AdminAssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Post('cleanup')
  @HttpCode(HttpStatus.OK)
  cleanup(): Promise<{ purged: number }> {
    return this.assets.cleanup();
  }
}
