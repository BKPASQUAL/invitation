// One guest on the guest list (shared by the server storage and the /guests page).
export const MAX_NAME = 60;
export const MAX_WISHES = 500;

// A guest's answer from the RSVP form. If they answer again, the newest one is kept.
export type Reply = {
  attending: boolean;
  message?: string;
  name?: string;
  at: number;
};

export type Guest = {
  id: string;
  name: string;
  phone: string;
  addedBy?: string;
  sentAt?: number;
  sentBy?: string;
  sentTimes?: number;
  reply?: Reply;
};
