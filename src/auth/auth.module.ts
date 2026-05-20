import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { UsersModule } from "../users/users.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { JwtStrategy } from "./jwt.strategy";
import { JwtTokenModule } from "./jwt-token.module";

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtTokenModule
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, JwtStrategy],
  exports: [JwtTokenModule, JwtAuthGuard]
})
export class AuthModule {}
