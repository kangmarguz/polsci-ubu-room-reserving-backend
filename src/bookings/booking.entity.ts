import { PublicUser } from "../users/user.entity";
import { Room } from "../rooms/room.entity";

export interface Booking {
  id: string;
  title?: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  roomId: string;
  user?: PublicUser;
  room?: Room;
}
