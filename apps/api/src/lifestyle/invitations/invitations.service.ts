import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InvitationStatus } from "../../generated/prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getPendingInvitations(userId: string) {
    this.logger.log(`Fetching pending invitations for user ${userId}`);
    return this.prisma.watchlistInvitation.findMany({
      where: { receiverId: userId, status: InvitationStatus.PENDING },
      include: {
        sender: { select: { id: true, name: true, email: true, image: true } },
        watchlist: { select: { id: true, name: true, userId: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async acceptInvitation(invitationId: string, userId: string) {
    this.logger.log(`User ${userId} accepting invitation ${invitationId}`);
    const invitation = await this.prisma.watchlistInvitation.findUnique({
      where: { id: invitationId },
    });

    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    if (invitation.receiverId !== userId) {
      throw new ForbiddenException("You cannot respond to this invitation");
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new ConflictException("Invitation has already been responded to");
    }

    return this.prisma.watchlistInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.ACCEPTED },
    });
  }

  async rejectInvitation(invitationId: string, userId: string) {
    this.logger.log(`User ${userId} rejecting invitation ${invitationId}`);
    const invitation = await this.prisma.watchlistInvitation.findUnique({
      where: { id: invitationId },
    });

    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    if (invitation.receiverId !== userId) {
      throw new ForbiddenException("You cannot respond to this invitation");
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new ConflictException("Invitation has already been responded to");
    }

    return this.prisma.watchlistInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.REJECTED },
    });
  }
}
