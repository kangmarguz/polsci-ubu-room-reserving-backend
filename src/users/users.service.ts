import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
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
        role: true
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
    const { password, ...userUpdates } = updateUserDto;

    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: {
          ...userUpdates,
          ...(userUpdates.role ? { role: userUpdates.role as PrismaUserRole } : {}),
          ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {})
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
