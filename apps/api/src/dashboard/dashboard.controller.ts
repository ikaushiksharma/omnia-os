import { Controller, Get } from "@nestjs/common";
import { DashboardService } from "./dashboard.service";
import { Session } from "@thallesp/nestjs-better-auth";
type UserSession = import("@thallesp/nestjs-better-auth").UserSession;

@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  getDashboardData(@Session() session: UserSession) {
    return this.dashboardService.getDashboardData(session.user.id);
  }
}
