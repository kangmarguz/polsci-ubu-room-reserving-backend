import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from "class-validator";

export class UpdateRoomDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  roomName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  roomNumber?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  maxCapacity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  location?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(30)
  amenities?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
