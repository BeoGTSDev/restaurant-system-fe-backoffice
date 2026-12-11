export type Station = { code: string; name: string; color: string; prepMinutes: number };
export type KitchenItem = {
  id: number; orderId: number; orderNumber?: number; tableName: string; productName: string;
  categoryName: string; quantity: number; status: string; note?: string; stationCode: string;
  stationName: string; stationColor: string; createdAt: string; updatedAt: string; expectedAt?: string | null;
  overdue: boolean; guestLanguage?: string; allergies: string[]; tableNote?: string;
  nationality?: string; guestCount?: string; billCreatedAt?: string; orderedByName?: string;
  courseTiming?: string; priority?: string; prepMinutes?: number; displayName?: string;
  firedAt?: string; cookingAt?: string; pickupAt?: string; servedAt?: string;
  previousStatus?: string;
};
export type TableTicket = {
  billId?: number; orderId?: number;
  tableId: number; tableName: string; orderNumber?: number; guestLanguage?: string;
  allergies: string[]; tableNote?: string; earliestExpectedAt?: string | null; items: KitchenItem[];
  nationality?: string; guestCount?: string; billCreatedAt?: string; orderedByName?: string; courseTiming?: string;
  completedAt?: string; durationMinutes?: number;
};
export type User = { fullName: string; role: string; permissions: string[] };
export type KitchenEvent = { id:number; orderItemId:number; tableId:number; productName?:string; fromStatus?:string; toStatus:string; action:string; reason?:string; performerName?:string; createdAt:string };

