import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserRole } from "./user-role.enum";
import { PublicUser } from "./user.entity";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query("includeInactive") includeInactive?: string): Promise<PublicUser[]> {
    return this.usersService.findAll(includeInactive === "true");
  }

  @Get(":id")
  findOne(@Param("id") id: string): Promise<PublicUser> {
    return this.usersService.findOne(id);
  }

  @Post()
  create(@Body() createUserDto: CreateUserDto): Promise<PublicUser> {
    return this.usersService.create(createUserDto);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  update(
    @Param("id") id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: AuthUser
  ): Promise<PublicUser> {
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isOwner = currentUser.id === id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException("You can update only your own user");
    }

    if (!isAdmin && updateUserDto.role) {
      throw new ForbiddenException("Only admin users can update role");
    }

    if (!isAdmin && updateUserDto.isActive !== undefined) {
      throw new ForbiddenException("Only admin users can update active status");
    }

    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  remove(@Param("id") id: string): Promise<PublicUser> {
    return this.usersService.remove(id);
  }
}
