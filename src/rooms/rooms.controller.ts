import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UserRole } from "../users/user-role.enum";
import { CreateRoomDto } from "./dto/create-room.dto";
import { UpdateRoomDto } from "./dto/update-room.dto";
import { Room } from "./room.entity";
import { RoomsService } from "./rooms.service";

@Controller("rooms")
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  findAll(@Query("includeInactive") includeInactive?: string): Promise<Room[]> {
    return this.roomsService.findAll(includeInactive === "true");
  }

  @Get(":id")
  findOne(@Param("id") id: string): Promise<Room> {
    return this.roomsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() createRoomDto: CreateRoomDto, @CurrentUser() currentUser: AuthUser): Promise<Room> {
    this.ensureAdmin(currentUser);
    return this.roomsService.create(createRoomDto);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  update(@Param("id") id: string, @Body() updateRoomDto: UpdateRoomDto, @CurrentUser() currentUser: AuthUser): Promise<Room> {
    this.ensureAdmin(currentUser);
    return this.roomsService.update(id, updateRoomDto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  remove(@Param("id") id: string, @CurrentUser() currentUser: AuthUser): Promise<Room> {
    this.ensureAdmin(currentUser);
    return this.roomsService.remove(id);
  }

  private ensureAdmin(currentUser: AuthUser): void {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Only admin users can manage rooms");
    }
  }
}
