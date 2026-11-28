import {PhaseModel} from "../../features/configuration/periode-mandat/models/phase.model";
import {AcademicInfoRequest} from "./member-data.model";

export enum RegistrationStatus {
  EXPIRED = "EXPIRED",
  COMPLETED = "COMPLETED",
  UNCOMPLETED = "UNCOMPLETED",
  CANCELLED = "CANCELLED"
}

export enum TypeInscription {
  INITIAL = "INITIAL",
  REINSCRIPTION = "REINSCRIPTION"
}

export interface RegistrationModel {
  id: string;
  member: string;
  memberNumber?: string;
  mandatName: string;
  phase: PhaseModel;
  dateInscription: string;
  registrationType: TypeInscription;
  statusPayment: boolean;
  registrationStatus: RegistrationStatus;
  amount?: number;
  receiptNumber?: string;
  paymentMethod?: string;
  paymentDate?: string;
  academicSnapshot?: AcademicInfoRequest;
}
