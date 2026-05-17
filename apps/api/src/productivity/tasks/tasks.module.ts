import { Module } from "@nestjs/common";
import { ProjectsController } from "./projects.controller";
import { TodoController } from "./todo.controller";
import { ProjectsService } from "./projects.service";
import { PrismaService } from "../../common/prisma/prisma.service";

@Module({
  controllers: [ProjectsController, TodoController],
  providers: [ProjectsService, PrismaService],
})
export class TasksModule {}
