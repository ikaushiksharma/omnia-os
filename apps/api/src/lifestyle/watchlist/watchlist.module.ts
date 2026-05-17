import { Module } from "@nestjs/common";
import { WatchlistController } from "./watchlist.controller";
import { WatchlistService } from "./watchlist.service";
import { PrismaService } from "../../common/prisma/prisma.service";

@Module({
  controllers: [WatchlistController],
  providers: [WatchlistService, PrismaService],
})
export class WatchlistModule {}
