import { Timestamp } from "firebase/firestore";

export interface UserProfile {
  id: string; // auth.uid
  displayName: string;
  photoURL: string;
  phoneNumber?: string;
  city?: string;
  rating?: number;
  completedJobsCount?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Work {
  id: string; // document ID
  name: string;
  photos: string[];
  description: string;
  videoLink: string;
  minPieces: number;
  totalPieces: number;
  remainingPieces: number;
  pricePerPiece: number;
  status: "available" | "full";
  createdAt: Timestamp;
  location?: { lat: number; lng: number };
}

export type ProductionStage = 
  | "applied"            // Applied by worker, waiting for admin review/call
  | "contacted"          // Admin called worker, discussion in progress
  | "allotted_dispatched"// Work approved & raw materials / pieces dispatched
  | "in_production"      // Worker is actively making pieces
  | "delivered_received" // Pieces received by factory, inspection underway
  | "completed"          // Quality checked, payment settled
  | "rejected";          // Application rejected

export interface Application {
  id: string; // {workId}_{userId}
  userId: string;
  workId: string;
  requestedPieces: number;
  appliedAt: Timestamp;
  status: "pending" | "accepted" | "rejected";
  applicantName: string;
  applicantPhoto: string;
  workName: string;
  pricePerPiece?: number;

  // Worker contact & evaluation
  workerPhone?: string;
  workerAddress?: string;
  workerExperience?: string;
  workerRating?: number; // e.g. 4.8 / 5.0
  workerCompletedOrders?: number;

  // Factory Production & Delivery Management
  productionStage?: ProductionStage;
  piecesDispatched?: number;
  piecesReceived?: number;       // Pieces received back from worker
  piecesDefective?: number;      // Defective / damaged pieces
  piecesApproved?: number;       // Good pieces approved for payout
  deliveryDateExpected?: string; // Expected delivery date
  actualDeliveredAt?: Timestamp;
  paymentStatus?: "unpaid" | "partially_paid" | "paid";
  totalPayoutAmount?: number;
  adminNotes?: string;
  assignedAdminName?: string;

  // Rating given by Admin to Worker after batch completion
  adminReviewRating?: number;
  adminReviewFeedback?: string;
}
