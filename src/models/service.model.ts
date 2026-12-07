
import { ObjectId } from "mongodb";

// Service approval status
export type ServiceStatus = "pending" | "approved" | "rejected";

// Service document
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

// Create service input
export interface CreateServiceInput {
  title: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images?: string[];
}
