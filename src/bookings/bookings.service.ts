import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { Booking as PrismaBooking, Room as PrismaRoom, User as PrismaUser } from "@prisma/client";
import { AuthUser } from "../auth/auth-user";
import { PrismaService } from "../prisma/prisma.service";
import { Room } from "../rooms/room.entity";
import { UserRole } from "../users/user-role.enum";
import { PublicUser } from "../users/user.entity";
import { Booking } from "./booking.entity";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { UpdateBookingDto } from "./dto/update-booking.dto";

type BookingWithRelations = PrismaBooking & {
  user?: PrismaUser;
  room?: PrismaRoom;
};

@Injectable()
export class BookingsService {
  private readonly businessStartHour = 9;
  private readonly businessEndHour = 20;

  constructor(private readonly prisma: PrismaService) {}

  async findAll(includeInactive = false): Promise<Booking[]> {
    const bookings = await this.prisma.booking.findMany({
      where: includeInactive ? undefined : { isActive: true },
      include: { user: true, room: true },
      orderBy: { startAt: "asc" }
    });

    return bookings.map((booking) => this.toBooking(booking));
  }

  async findOne(id: string): Promise<Booking> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { user: true, room: true }
    });

    if (!booking) {
      throw new NotFoundException(`Booking ${id} was not found`);
    }

    return this.toBooking(booking);
  }

  async create(createBookingDto: CreateBookingDto, currentUser: AuthUser): Promise<Booking> {
    const startAt = this.parseDate(createBookingDto.startAt, "startAt");
    const endAt = this.parseDate(createBookingDto.endAt, "endAt");

    this.validateBookingTime(startAt, endAt);
    await this.ensureActiveRoomExists(createBookingDto.roomId);
    await this.ensureRoomIsAvailable(createBookingDto.roomId, startAt, endAt);

    const booking = await this.prisma.booking.create({
      data: {
        title: createBookingDto.title,
        startAt,
        endAt,
        roomId: createBookingDto.roomId,
        userId: currentUser.id
      },
      include: { user: true, room: true }
    });

    return this.toBooking(booking);
  }

  async update(id: string, updateBookingDto: UpdateBookingDto, currentUser: AuthUser): Promise<Booking> {
    const booking = await this.findBookingById(id);
    this.ensureCanManageBooking(booking, currentUser);

    const startAt = updateBookingDto.startAt ? this.parseDate(updateBookingDto.startAt, "startAt") : booking.startAt;
    const endAt = updateBookingDto.endAt ? this.parseDate(updateBookingDto.endAt, "endAt") : booking.endAt;
    const roomId = updateBookingDto.roomId ?? booking.roomId;

    this.validateBookingTime(startAt, endAt);
    await this.ensureActiveRoomExists(roomId);
    await this.ensureRoomIsAvailable(roomId, startAt, endAt, id);

    const updatedBooking = await this.prisma.booking.update({
      where: { id },
      data: {
        title: updateBookingDto.title,
        startAt,
        endAt,
        roomId,
        ...(updateBookingDto.isActive !== undefined ? { isActive: updateBookingDto.isActive } : {})
      },
      include: { user: true, room: true }
    });

    return this.toBooking(updatedBooking);
  }

  async remove(id: string, currentUser: AuthUser): Promise<Booking> {
    return this.update(id, { isActive: false }, currentUser);
  }

  private async findBookingById(id: string): Promise<PrismaBooking> {
    const booking = await this.prisma.booking.findUnique({ where: { id } });

    if (!booking) {
      throw new NotFoundException(`Booking ${id} was not found`);
    }

    return booking;
  }

  private ensureCanManageBooking(booking: PrismaBooking, currentUser: AuthUser): void {
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isOwner = booking.userId === currentUser.id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException("You can update only your own booking");
    }
  }

  private parseDate(value: string, fieldName: string): Date {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${fieldName} must be a valid date`);
    }

    return date;
  }

  private validateBookingTime(startAt: Date, endAt: Date): void {
    if (startAt >= endAt) {
      throw new BadRequestException("startAt must be before endAt");
    }

    if (!this.isSameLocalDate(startAt, endAt)) {
      throw new BadRequestException("Booking must start and end on the same date");
    }

    if (!this.isInsideBusinessHours(startAt, endAt)) {
      throw new BadRequestException("Booking time must be between 09:00 and 20:00");
    }
  }

  private isSameLocalDate(startAt: Date, endAt: Date): boolean {
    return (
      startAt.getFullYear() === endAt.getFullYear() &&
      startAt.getMonth() === endAt.getMonth() &&
      startAt.getDate() === endAt.getDate()
    );
  }

  private isInsideBusinessHours(startAt: Date, endAt: Date): boolean {
    const startMinutes = startAt.getHours() * 60 + startAt.getMinutes();
    const endMinutes = endAt.getHours() * 60 + endAt.getMinutes();

    return startMinutes >= this.businessStartHour * 60 && endMinutes <= this.businessEndHour * 60;
  }

  private async ensureActiveRoomExists(roomId: string): Promise<void> {
    const room = await this.prisma.room.findFirst({
      where: { id: roomId, isActive: true },
      select: { id: true }
    });

    if (!room) {
      throw new NotFoundException(`Room ${roomId} was not found`);
    }
  }

  private async ensureRoomIsAvailable(roomId: string, startAt: Date, endAt: Date, excludeBookingId?: string): Promise<void> {
    const overlappingBooking = await this.prisma.booking.findFirst({
      where: {
        roomId,
        isActive: true,
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
        startAt: { lt: endAt },
        endAt: { gt: startAt }
      },
      select: { id: true }
    });

    if (overlappingBooking) {
      throw new ConflictException("Room is already booked for this time");
    }
  }

  private toBooking(booking: BookingWithRelations): Booking {
    return {
      id: booking.id,
      title: booking.title ?? undefined,
      startAt: booking.startAt,
      endAt: booking.endAt,
      isActive: booking.isActive,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      userId: booking.userId,
      roomId: booking.roomId,
      user: booking.user ? this.toPublicUser(booking.user) : undefined,
      room: booking.room ? this.toRoom(booking.room) : undefined
    };
  }

  private toPublicUser(user: PrismaUser): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  private toRoom(room: PrismaRoom): Room {
    return {
      ...room,
      location: room.location ?? undefined,
      amenities: JSON.parse(room.amenities) as string[]
    };
  }
}
