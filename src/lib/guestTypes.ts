// One guest on the guest list (shared by the server storage and the /guests page).
export type Guest = {
  id: string;
  name: string;
  phone: string;
  addedBy?: string;
  sentAt?: number;
  sentBy?: string;
  sentTimes?: number;
};
