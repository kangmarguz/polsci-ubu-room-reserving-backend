import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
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
  create(@Body() createRoomDto: CreateRoomDto): Promise<Room> {
    return this.roomsService.create(createRoomDto);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() updateRoomDto: UpdateRoomDto): Promise<Room> {
    return this.roomsService.update(id, updateRoomDto);
  }

  @Delete(":id")
  remove(@Param("id") id: string): Promise<Room> {
    return this.roomsService.remove(id);
  }
}
