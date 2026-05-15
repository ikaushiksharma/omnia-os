import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";
import { WatchlistModule } from "./lifestyle/watchlist/watchlist.module";
import { ConfigModule } from "@nestjs/config";
import { NotesModule } from "./productivity/notes/notes.module";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { auth } from "@repo/auth";
import { EmailModule } from "./communications/email/email.module";
import { TasksModule } from "./productivity/tasks/tasks.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ".env" }),
    AuthModule.forRoot({ auth }),
    WatchlistModule,
    NotesModule,
    EmailModule,
    TasksModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
