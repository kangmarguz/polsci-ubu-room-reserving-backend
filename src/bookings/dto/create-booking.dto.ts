import { IsDateString, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;
}
