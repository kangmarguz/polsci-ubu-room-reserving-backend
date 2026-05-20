import { Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { JwtTokenModule } from "./jwt-token.module";

@Module({
  imports: [
    UsersModule,
    JwtTokenModule
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [JwtTokenModule, JwtAuthGuard]
})
export class AuthModule {}
