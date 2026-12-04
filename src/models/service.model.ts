
import { ObjectId } from "mongodb";

export type ServiceStatus = "pending" | "approved" | "rejected";

export interface ServiceDocument {
  _id?: ObjectId;

  vendorId: string;

  title: string;
  category: string;
  description: string;

  price: number;
  location: string;

  images: string[];

  status: ServiceStatus;
  isActive: boolean;

  rejectionReason?: string;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateServiceInput {
  title: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images?: string[];
}
