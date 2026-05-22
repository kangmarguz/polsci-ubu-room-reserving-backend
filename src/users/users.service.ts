import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma, UserRole as PrismaUserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../auth/auth-user";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { PublicUser, User } from "./user.entity";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService
  ) {}

  async findAll(includeInactive = false): Promise<PublicUser[]> {
    const users = await this.prisma.user.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { createdAt: "desc" }
    });

    return users.map((user) => this.toPublicUser(user));
  }

  async findOne(id: string): Promise<PublicUser> {
    return this.toPublicUser(await this.findUserById(id));
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findActiveAuthUser(id: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findFirst({
      where: { id, isActive: true },
      select: {
        id: true,
        email: true,
        role: true,
        mustChangePassword: true
      }
    });

    return user;
  }

  async create(createUserDto: CreateUserDto): Promise<PublicUser> {
    try {
      const user = await this.prisma.user.create({
        data: {
          name: createUserDto.name,
          email: createUserDto.email,
          passwordHash: await bcrypt.hash(createUserDto.password, 10),
          role: PrismaUserRole.USER
        }
      });

      return this.toPublicUser(user);
    } catch (error) {
      this.handlePrismaConflict(error, "Email already exists");
      throw error;
    }
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<PublicUser> {
    const { oldPassword, password, resetPasswordToDefault, ...userUpdates } = updateUserDto;

    if (password) {
      await this.ensureOldPasswordIsCorrect(id, oldPassword);
    }

    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: {
          ...userUpdates,
          ...(userUpdates.role ? { role: userUpdates.role as PrismaUserRole } : {}),
          ...(password ? { mustChangePassword: false, passwordHash: await bcrypt.hash(password, 10) } : {}),
          ...(resetPasswordToDefault ? { mustChangePassword: true, passwordHash: await bcrypt.hash("123456", 10) } : {})
        }
      });

      return this.toPublicUser(user);
    } catch (error) {
      this.handlePrismaNotFound(error, `User ${id} was not found`);
      this.handlePrismaConflict(error, "Email already exists");
      throw error;
    }
  }

  remove(id: string): Promise<PublicUser> {
    return this.update(id, { isActive: false });
  }

  private async ensureOldPasswordIsCorrect(id: string, oldPassword?: string): Promise<void> {
    if (!oldPassword) {
      throw new BadRequestException("oldPassword is required to change password");
    }

    const user = await this.findUserById(id);
    const passwordMatches = await bcrypt.compare(oldPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new UnauthorizedException("Old password is incorrect");
    }
  }

  private async findUserById(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User ${id} was not found`);
    }

    return user;
  }

  private toPublicUser(user: User): PublicUser {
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
