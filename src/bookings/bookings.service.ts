import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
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

type BookingFindAllOptions = {
  includeInactive?: boolean;
  startDate?: string;
  endDate?: string;
};

@Injectable()
export class BookingsService {
  private readonly businessStartMinutes = 9 * 60;
  private readonly businessEndMinutes = 20 * 60;

  constructor(private readonly prisma: PrismaService) {}

  async findAll(options: BookingFindAllOptions = {}): Promise<Booking[]> {
    const startDate = options.startDate ? this.parseDateOnly(options.startDate, "startDate") : undefined;
    const endDate = options.endDate ? this.parseDateOnly(options.endDate, "endDate") : undefined;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException("startDate must be before or equal to endDate");
    }

    const bookings = await this.prisma.booking.findMany({
      where: {
        ...(options.includeInactive ? {} : { isActive: true }),
        ...(startDate ? { endDate: { gte: startDate } } : {}),
        ...(endDate ? { startDate: { lte: endDate } } : {})
      },
      include: { user: true, room: true },
      orderBy: [{ startDate: "asc" }, { startTime: "asc" }]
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
    const startDate = this.parseDateOnly(createBookingDto.startDate, "startDate");
    const endDate = this.parseDateOnly(createBookingDto.endDate, "endDate");

    this.validateBookingRange(startDate, endDate, createBookingDto.startTime, createBookingDto.endTime);
    await this.ensureActiveRoomExists(createBookingDto.roomId);
    await this.ensureRoomIsAvailable(createBookingDto.roomId, startDate, endDate, createBookingDto.startTime, createBookingDto.endTime);

    const booking = await this.prisma.booking.create({
      data: {
        title: createBookingDto.title,
        startDate,
        endDate,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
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
    this.ensureCanChangeStatus(updateBookingDto, currentUser);

    const startDate = updateBookingDto.startDate
      ? this.parseDateOnly(updateBookingDto.startDate, "startDate")
      : booking.startDate;
    const endDate = updateBookingDto.endDate ? this.parseDateOnly(updateBookingDto.endDate, "endDate") : booking.endDate;
    const startTime = updateBookingDto.startTime ?? booking.startTime;
    const endTime = updateBookingDto.endTime ?? booking.endTime;
    const roomId = updateBookingDto.roomId ?? booking.roomId;
    const nextStatus = updateBookingDto.status ?? booking.status;

    if (nextStatus !== BookingStatus.REJECTED) {
      this.validateBookingRange(startDate, endDate, startTime, endTime);
      await this.ensureActiveRoomExists(roomId);
    }

    if (nextStatus === BookingStatus.APPROVED) {
      await this.ensureRoomIsAvailable(roomId, startDate, endDate, startTime, endTime, id);
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { id },
      data: {
        title: updateBookingDto.title,
        startDate,
        endDate,
        startTime,
        endTime,
        roomId,
        ...(updateBookingDto.status ? { status: updateBookingDto.status } : {}),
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

  private ensureCanChangeStatus(updateBookingDto: UpdateBookingDto, currentUser: AuthUser): void {
    if (updateBookingDto.status && currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Only admin users can update booking status");
    }
  }

  private parseDateOnly(value: string, fieldName: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${fieldName} must use YYYY-MM-DD format`);
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${fieldName} must be a valid date`);
    }

    return date;
  }

  private validateBookingRange(startDate: Date, endDate: Date, startTime: string, endTime: string): void {
    if (startDate > endDate) {
      throw new BadRequestException("startDate must be before or equal to endDate");
    }

    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);

    if (startMinutes >= endMinutes) {
      throw new BadRequestException("startTime must be before endTime");
    }

    if (startMinutes < this.businessStartMinutes || endMinutes > this.businessEndMinutes) {
      throw new BadRequestException("Booking time must be between 09:00 and 20:00");
    }
  }

  private timeToMinutes(value: string): number {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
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

  private async ensureRoomIsAvailable(
    roomId: string,
    startDate: Date,
    endDate: Date,
    startTime: string,
    endTime: string,
    excludeBookingId?: string
  ): Promise<void> {
    const overlappingBooking = await this.prisma.booking.findFirst({
      where: {
        roomId,
        isActive: true,
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
        status: BookingStatus.APPROVED,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
        startTime: { lt: endTime },
        endTime: { gt: startTime }
      },
      select: { id: true }
    });

    if (overlappingBooking) {
      throw new ConflictException("Room is already booked for this date and time");
    }
  }

  private toBooking(booking: BookingWithRelations): Booking {
    return {
      id: booking.id,
      title: booking.title ?? undefined,
      startDate: booking.startDate,
      endDate: booking.endDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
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
      mustChangePassword: user.mustChangePassword,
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
