import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";
import { WatchlistModule } from "./lifestyle/watchlist/watchlist.module";
import { ConfigModule } from "@nestjs/config";
import { NotesModule } from "./productivity/notes/notes.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ".env" }),
    WatchlistModule,
    NotesModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
