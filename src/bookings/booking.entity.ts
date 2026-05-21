import { PublicUser } from "../users/user.entity";
import { Room } from "../rooms/room.entity";

export type BookingStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Booking {
  id: string;
  title?: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  roomId: string;
  user?: PublicUser;
  room?: Room;
}
