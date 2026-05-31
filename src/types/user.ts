export type Role = 'PATIENT' | 'PHYSIOTHERAPIST';

export interface BaseUser {
  id: string;
  email: string;
  fullName?: string;
  role: Role;
  isOnboarded: boolean;
  createdAt?: string;
}

export interface PatientUser extends BaseUser {
  role: 'PATIENT';
  assignedPhysioId?: string | null;
}

export interface PhysioUser extends BaseUser {
  role: 'PHYSIOTHERAPIST';
  clinicId?: string | null;
  mdcnRegistration?: string | null;
  registrationVerified?: boolean;
}

export type User = PatientUser | PhysioUser;
