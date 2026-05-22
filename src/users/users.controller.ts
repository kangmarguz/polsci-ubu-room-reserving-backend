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
  @UseGuards(JwtAuthGuard)
  findAll(@Query("includeInactive") includeInactive: string | undefined, @CurrentUser() currentUser: AuthUser): Promise<PublicUser[]> {
    this.ensureAdmin(currentUser);
    return this.usersService.findAll(includeInactive === "true");
  }

  @Get(":id")
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id") id: string, @CurrentUser() currentUser: AuthUser): Promise<PublicUser> {
    this.ensureCanReadUser(id, currentUser);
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

    if (!isAdmin && updateUserDto.resetPasswordToDefault !== undefined) {
      throw new ForbiddenException("Only admin users can reset password");
    }

    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  remove(@Param("id") id: string, @CurrentUser() currentUser: AuthUser): Promise<PublicUser> {
    this.ensureAdmin(currentUser);
    return this.usersService.remove(id);
  }

  private ensureAdmin(currentUser: AuthUser): void {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Only admin users can manage users");
    }
  }

  private ensureCanReadUser(id: string, currentUser: AuthUser): void {
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isOwner = currentUser.id === id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException("You can view only your own user");
    }
  }
}
