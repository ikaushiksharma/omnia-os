import { Body, Controller, Get, Patch } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { SetPasswordDto } from './dto/set-password.dto'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { UserService } from './user.service'

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  me(@Session() session: UserSession) {
    return this.userService.getProfile(session.user.id)
  }

  @Patch('profile')
  updateProfile(@Session() session: UserSession, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(session.user.id, dto)
  }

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
