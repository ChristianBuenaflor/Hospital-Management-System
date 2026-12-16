export interface Doctor {
    id: string;
    profile_img: string;
    doctor_name: string;
    email: string | null;
    role: string;
    specialization_id: number;
    years_of_experience: number;
    consultation_fee: string;
    qualifications: string;
    about: string | null;
    university_graduated: string | null;
    is_archived: number;
    created_at: string;
    updated_at: string;
    specialization?: {
        id: number;
        specialization_name: string;
        description: string;
        common_conditions: string;
        is_archived: number;
        created_at: string;
        updated_at: string;
    };
    available_days?: Array<{
        id: number;
        doctor_id: number;
        day_of_week: string;
        created_at: string;
        updated_at: string;
    }>;
}

export interface Specialization {
    id: number;
    specialization_name: string;
}

export interface CreateDoctorRequest {
    doctor_name: string;
    email: string;
    password: string;
    specialization_id: number;
    years_of_experience: number;
    consultation_fee: number;
    qualifications: string;
    about?: string;
    university_graduated?: string;
    available_days: string[];
    profile_img?: File;
}


export interface Appointment {
    id: string;
    appointment_no: string;
    patient_id: string;
    doctor_id: string;
    appointment_date: string;
    appointment_time: string;
    reason_for_visit: string;
    notes: string | null;
    status: string;
    is_archived: number;
    created_at: string;
    updated_at: string;
    patient: Patient;
    doctor: Doctor;
}


export interface User {
    id: number;
    full_name: string;
    email: string;
    role: string;
    address?: string;
    age?: number;
    gender?: string;
    phone_number?: string;
    profile_img?: string;
}

export interface UserData {
    id: number
    full_name?: string
    doctor_name?: string
    username?: string
    email: string
    profile_img?: string
    role?: string
    phone_number?: string
    address?: string
    age?: number
    gender?: string
}

export interface Specialty {
    id: string;
    name: string;
    icon: string;
}

export interface DoctorStats {
    earnings: number;
    appointments: number;
    patients: number;
}

export interface Patient {
    id: string;
    full_name: string;
    profile_img: string;
    age: number;
    role: string;
    gender: string;
    phone_number: string;
    email: string;
    address: string;
    is_archived: number;
    created_at: string;
    updated_at: string;
}

export interface PatientsResponse {
    isSuccess: boolean;
    message: string;
    data: Patient[];
    pagination: PaginationInfo;
}


export interface AppointmentsResponse {
    isSuccess: boolean;
    message: string;
    data: Appointment[];
    pagination: PaginationInfo;
}

export interface PaginationInfo {
    current_page: number;
    per_page: string;
    total: number;
    last_page: number;
    has_more_pages: boolean;
}

export interface DoctorsResponse {
    isSuccess: boolean;
    message: string;
    data: Doctor[];
    pagination: PaginationInfo;
}

export interface PatientProfile {
    id: number
    full_name: string
    email: string
    phone_number?: string
    age?: number
    gender?: string
    address?: string
    profile_img?: string
    date_of_birth?: string
}
