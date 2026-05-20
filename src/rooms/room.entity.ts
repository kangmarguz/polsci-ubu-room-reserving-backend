export interface Room {
  id: string;
  roomName: string;
  roomNumber: string;
  maxCapacity: number;
  location?: string;
  amenities: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
