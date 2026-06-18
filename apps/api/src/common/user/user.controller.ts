import { Body, Controller, Get, Patch } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { SetPasswordDto } from './dto/set-password.dto'
import { UserService } from './user.service'

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('has-password')
  async hasPassword(@Session() session: UserSession) {
    const hasPassword = await this.userService.hasPassword(session.user.id)
    return { hasPassword }
  }

  @Patch('password')
  async setPassword(@Session() session: UserSession, @Body() dto: SetPasswordDto) {
    await this.userService.setPassword(session.user.id, dto.newPassword, dto.currentPassword)
    return { message: 'Password updated successfully.' }
  }
}
