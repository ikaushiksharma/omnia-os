import { Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { plainToInstance } from "class-transformer";
import { InvitationResponseDto } from "../watchlist/dto/invitation-response.dto";
import { InvitationsService } from "./invitations.service";

@Controller("lifestyle/invitations")
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get()
  async getPendingInvitations(@Session() session: UserSession): Promise<InvitationResponseDto[]> {
    const invitations = await this.invitationsService.getPendingInvitations(session.user.id);
    return plainToInstance(InvitationResponseDto, invitations, { excludeExtraneousValues: true });
  }

  @Post(":id/accept")
  @HttpCode(HttpStatus.OK)
  async acceptInvitation(
    @Session() session: UserSession,
    @Param("id") id: string,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.invitationsService.acceptInvitation(id, session.user.id);
    return plainToInstance(InvitationResponseDto, invitation, { excludeExtraneousValues: true });
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  async rejectInvitation(
    @Session() session: UserSession,
    @Param("id") id: string,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.invitationsService.rejectInvitation(id, session.user.id);
    return plainToInstance(InvitationResponseDto, invitation, { excludeExtraneousValues: true });
  }
}
