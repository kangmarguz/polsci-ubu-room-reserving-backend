import { PublicUser } from "../users/user.entity";
import { Room } from "../rooms/room.entity";

export interface Booking {
  id: string;
  title?: string;
  startAt: Date;
  endAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  roomId: string;
  user?: PublicUser;
  room?: Room;
}
