import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Booking } from "./booking.entity";
import { BookingsService } from "./bookings.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { UpdateBookingDto } from "./dto/update-booking.dto";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findAll(
    @Query("includeInactive") includeInactive?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string
  ): Promise<Booking[]> {
    return this.bookingsService.findAll({
      endDate,
      includeInactive: includeInactive === "true",
      startDate
    });
  }

  @Get(":id")
  findOne(@Param("id") id: string): Promise<Booking> {
    return this.bookingsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() createBookingDto: CreateBookingDto, @CurrentUser() currentUser: AuthUser): Promise<Booking> {
    return this.bookingsService.create(createBookingDto, currentUser);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  update(
    @Param("id") id: string,
    @Body() updateBookingDto: UpdateBookingDto,
    @CurrentUser() currentUser: AuthUser
  ): Promise<Booking> {
    return this.bookingsService.update(id, updateBookingDto, currentUser);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  remove(@Param("id") id: string, @CurrentUser() currentUser: AuthUser): Promise<Booking> {
    return this.bookingsService.remove(id, currentUser);
  }
}
