import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Room as PrismaRoom } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateRoomDto } from "./dto/create-room.dto";
import { UpdateRoomDto } from "./dto/update-room.dto";
import { Room } from "./room.entity";

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(includeInactive = false): Promise<Room[]> {
    const rooms = await this.prisma.room.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { createdAt: "desc" }
    });

    return rooms.map((room) => this.toRoom(room));
  }

  async findOne(id: string): Promise<Room> {
    const room = await this.prisma.room.findUnique({ where: { id } });

    if (!room) {
      throw new NotFoundException(`Room ${id} was not found`);
    }

    return this.toRoom(room);
  }

  async create(createRoomDto: CreateRoomDto): Promise<Room> {
    try {
      const room = await this.prisma.room.create({
        data: {
          roomName: createRoomDto.roomName,
          roomNumber: createRoomDto.roomNumber,
          maxCapacity: createRoomDto.maxCapacity,
          location: createRoomDto.location,
          amenities: JSON.stringify(createRoomDto.amenities ?? [])
        }
      });

      return this.toRoom(room);
    } catch (error) {
      this.handlePrismaConflict(error, "Room number already exists");
      throw error;
    }
  }

  async update(id: string, updateRoomDto: UpdateRoomDto): Promise<Room> {
    const { amenities, ...roomUpdates } = updateRoomDto;

    try {
      const room = await this.prisma.room.update({
        where: { id },
        data: {
          ...roomUpdates,
          ...(amenities ? { amenities: JSON.stringify(amenities) } : {})
        }
      });

      return this.toRoom(room);
    } catch (error) {
      this.handlePrismaNotFound(error, `Room ${id} was not found`);
      this.handlePrismaConflict(error, "Room number already exists");
      throw error;
    }
  }

  async remove(id: string): Promise<Room> {
    try {
      const [, room] = await this.prisma.$transaction([
        this.prisma.booking.deleteMany({ where: { roomId: id } }),
        this.prisma.room.delete({ where: { id } })
      ]);

      return this.toRoom(room);
    } catch (error) {
      this.handlePrismaNotFound(error, `Room ${id} was not found`);
      throw error;
    }
  }

  private toRoom(room: PrismaRoom): Room {
    return {
      ...room,
      location: room.location ?? undefined,
      amenities: JSON.parse(room.amenities) as string[]
    };
  }

  private handlePrismaConflict(error: unknown, message: string): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ConflictException(message);
    }
  }

  private handlePrismaNotFound(error: unknown, message: string): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundException(message);
    }
  }
}
