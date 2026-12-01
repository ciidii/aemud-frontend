import {BourseModel} from "./bourse.model";
import {RegistrationModel} from "./RegistrationModel";
import {RegistrationOverview} from "./timeline.model";
import {AemudSection} from "./user.model";

export type MemberStatusType = 'ACTIVE' | 'INACTIVE' | 'ALUMNI' | 'SUSPENDED' | 'HONORARY' | 'ARCHIVED';

export interface MemberDataResponse {
  id: string;
  section?: AemudSection;
  memberNumber?: string;
  status?: MemberStatusType | string;
  isStudent?: boolean;
  personalInfo: PersonalInfo;
  membershipInfo: MembershipInfo;
  academicInfo: AcademicInfoRequest;
  addressInfo: AddressInfoRequest;
  contactInfo: ContactInfoRequest;
  bourse: BourseModel;
  clubs: Club[];
  commissions: Commission[];
  registrations?: RegistrationModel[];
  registrationOverview: RegistrationOverview;
  religiousKnowledge: ReligiousKnowledge;
  alumniProfile?: AlumniProfile;
  dynamicAttributes?: Record<string, any>;
}

export interface AlumniProfile {
  promotionYear?: string;
  lastDegreeObtained?: string;
  currentProfession?: string;
  companyOrInstitution?: string;
  industrySector?: string;
  residenceCity?: string;
  residenceCountry?: string;
  supportTypes?: string[];
}

export interface PersonalInfo {
  name: string;
  firstname: string;
  nationality: string;
  gender: string;
  birthday: number[]; // LocalDate is string in JSON
  maritalStatus: MaritalStatus;
}

export interface MembershipInfo {
  legacyInstitution: string;
  bacSeries: string;
  bacMention: string;
  yearOfBac: string;
  aemudCourses: string;
  otherCourses: string;
  participatedActivity: string;
  politicOrganisation: string;
}

export interface AcademicInfoRequest {
  institutionName: string;
  studiesDomain: string;
  studiesLevel: string;
}

export interface AddressInfoRequest {
  addressInDakar: string;
  addressToCampus: string;
  holidayAddress?: string;
}

export interface ContactInfoRequest {
  numberPhone: string;
  email: string;
  personToCalls: PersonToCall[];
}

export interface PersonToCall {
  lastname: string;
  firstname: string;
  requiredNumberPhone: string;
  optionalNumberPhone: string;
  relationship: string;
}

export interface Bourse {
  members: string[];
  bourseId: string;
  lebelle: string;
  montant: number;
}

export interface Club {
  id: string;
  name: string;
  members: string[];
}

export type CommissionAccessMode = 'OPEN' | 'COOPTATION';

export interface Commission {
  members: string[];
  id: string;
  name: string;
  section?: AemudSection;
  accessMode?: CommissionAccessMode;
}

export interface RegistrationResponse {
  member: string;
  phaseId: string;
  dateInscription: number[];
  registrationType: TypeInscription;
  statusPayment: boolean;
  registrationStatus: RegistrationStatus;
  academicSnapshot?: AcademicInfoRequest;
}

export enum ArabicProficiency {
  CANNOT_READ = 'CANNOT_READ',
  READ_ONLY = 'READ_ONLY',
  READ_AND_UNDERSTAND = 'READ_AND_UNDERSTAND'
}

export interface ReligiousKnowledge {
  arabicProficiency: ArabicProficiency | string;
  coranLevel: CORAN_LEVEL | string;
  aqida: Knowledge[];
  fiqh?: Knowledge[];
  fiqhs?: Knowledge[];
}

export interface Knowledge {
  acquired: boolean;
  bookName: string;
  teacherName: string;
  learningPlace: string;
}

export enum MaritalStatus {
  SINGLE = 'SINGLE',
  MARRIED = 'MARRIED',
  DIVORCED = 'DIVORCED'
}

export enum RegistrationStatus {
  EXPIRED = "EXPIRED",
  COMPLETED = "COMPLETED",
  UNCOMPLETED = "UNCOMPLETED",
}

export enum TypeInscription {
  REINSCRIPTION = 'REINSCRIPTION',
  INITIAL = 'INITIAL',
}

export enum CORAN_LEVEL {
  NONE = 'NONE',
  AMMAH = 'AMMAH',
  TABAARAKA = 'TABAARAKA',
  MUDJADALA = 'MUDJADALA',
  YASIN = 'YASIN',
  FURQANA = 'FURQANA'
}
