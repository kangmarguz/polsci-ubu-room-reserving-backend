import { Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { BookingsModule } from "./bookings/bookings.module";
import { RequestResponseLoggingInterceptor } from "./common/interceptors/request-response-logging.interceptor";
import { PrismaModule } from "./prisma/prisma.module";
import { RoomsModule } from "./rooms/rooms.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, UsersModule, RoomsModule, AuthModule, BookingsModule],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestResponseLoggingInterceptor
    }
  ]
})
export class AppModule {}
