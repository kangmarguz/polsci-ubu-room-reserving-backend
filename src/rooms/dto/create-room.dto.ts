import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from "class-validator";

export class CreateRoomDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  roomName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  roomNumber: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  maxCapacity: number;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  location?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(30)
  amenities?: string[];
}
