import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { CreateHabitDto } from './dto/create-habit.dto'
import { LogHabitDto } from './dto/log-habit.dto'

@Injectable()
export class HabitsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createHabitDto: CreateHabitDto) {
    return this.prisma.habit.create({
      data: {
        ...createHabitDto,
        userId
      }
    })
  }

  async findAll(userId: string) {
    return this.prisma.habit.findMany({
      where: { userId },
      include: {
        logs: true
      }
    })
  }

  async findOne(userId: string, id: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id, userId },
      include: {
        logs: true
      }
    })

    if (!habit) {
      throw new NotFoundException(`Habit with ID ${id} not found`)
    }

    return habit
  }

  async update(userId: string, id: string, updateHabitDto: any) {
    await this.findOne(userId, id) // Ensure it exists and belongs to user

    return this.prisma.habit.update({
      where: { id },
      data: updateHabitDto
    })
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id) // Ensure it exists and belongs to user

    return this.prisma.habit.delete({
      where: { id }
    })
  }

  async logHabit(userId: string, habitId: string, logHabitDto: LogHabitDto) {
    await this.findOne(userId, habitId) // Ensure it exists and belongs to user

    return this.prisma.habitLog.upsert({
      where: {
        habitId_date: {
          habitId,
          date: logHabitDto.date
        }
      },
      update: {
        status: logHabitDto.status,
        value: logHabitDto.value,
        note: logHabitDto.note
      },
      create: {
        habitId,
        userId,
        date: logHabitDto.date,
        status: logHabitDto.status,
        value: logHabitDto.value,
        note: logHabitDto.note
      }
    })
  }
}
