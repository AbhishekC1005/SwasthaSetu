// Common types used across the application

export interface User {
    id: string
    email: string
    full_name: string
    role: 'doctor' | 'patient'
    age?: number
    gender?: string
    height?: number
    weight?: number
    phone?: string
    specialization?: string
    experience_years?: number
    hospital_name?: string
    address?: string
    description?: string
    timings?: string
    doctor_id?: string
    medical_history?: string
    allergies?: string
    current_medications?: string
}

export interface Message {
    id: string
    sender_id: string
    receiver_id: string
    content: string
    timestamp: string
    read: boolean
}

export interface ChatContact {
    user_id: string
    full_name: string
    role: string
    last_message: string
    last_message_time: string
    unread_count: number
}

export interface DashboardStats {
    total_patients: number
    gender_distribution: {
        male: number
        female: number
        other: number
    }
    age_distribution?: {
        '0-18': number
        '19-35': number
        '36-50': number
        '51+': number
    }
}

export interface ConsultationRequest {
    id: string
    patient_id: string
    doctor_id: string
    patient_message?: string
    status: 'pending' | 'accepted' | 'rejected'
    created_at: string
    patient?: User
}

export interface MealItem {
    name: string
    quantity: string
    calories: number
}

export interface Meal {
    time: string
    items: MealItem[]
}

export interface DietPlan {
    id?: string
    patient_id: string
    meals: Meal[]
    notes?: string
}

export interface Medicine {
    name: string
    dosage: string
    frequency: string
    timing: string
}

export interface MedicinePlan {
    id?: string
    patient_id: string
    medicines: Medicine[]
    notes?: string
}

export interface ScheduleItem {
    id: string
    type: 'meal' | 'medicine' | 'water'
    name: string
    time?: string
    completed: boolean
    calories?: number
}

export interface FoodSearchResult {
    name: string
    calories?: number
    proteins?: number
    carbs?: number
    fats?: number
    fiber?: number
    image_url?: string
    brands?: string
}

export interface TrackingHistory {
    date: string
    calories: number
    water_ml: number
    steps: number
}

export interface ApiError {
    response?: {
        data?: {
            detail?: string
        }
        status?: number
    }
    message?: string
}
