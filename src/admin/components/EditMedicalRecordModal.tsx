// components/EditMedicalRecordModal.tsx
import React, { useState, useEffect } from 'react'
import { CalendarDays, ClipboardList, HeartPulse, Loader2, Mail, MapPin, Phone, Save, Stethoscope, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import API_BASE_URL from '@/utils/api'
import { getProfileImageUrl } from '@/utils/profileImage'

interface Patient {
    id: number
    full_name: string
    profile_img: string | null
    age: number
    role: string
    gender: string
    phone_number: string
    email: string
    address: string
    is_archived: number
    created_at: string
    updated_at: string
}

interface Doctor {
    id: number
    profile_img: string | null
    doctor_name: string
    email: string
    role: string
    specialization_id: number
    years_of_experience: number
    consultation_fee: string
    qualifications: string
    about: string
    university_graduated: string
    is_archived: number
    created_at: string
    updated_at: string
}

interface MedicalRecord {
    id: number
    patient_id: number
    doctor_id: number
    blood_pressure: string | null
    temperature: string | null
    heart_rate: string | null
    weight: string | null
    chief_complaint: string | null
    appointment_id: number | null
    diagnosis: string | null
    treatment: string | null
    treatment_plan: string | null
    notes: string | null
    follow_up_required: number
    prescription: string | null
    record_date: string
    is_archived: number
    created_at: string
    updated_at: string
    patient: Patient
    doctor: Doctor | null
}

interface EditMedicalRecordModalProps {
    isOpen: boolean
    onClose: () => void
    medicalRecord: MedicalRecord | null
    onUpdate: () => void
}

interface UpdateMedicalRecordForm {
    diagnosis: string
    treatment: string
    notes: string
    record_date: string
}

const EditMedicalRecordModal: React.FC<EditMedicalRecordModalProps> = ({
    isOpen,
    onClose,
    medicalRecord,
    onUpdate
}) => {
    const [isUpdating, setIsUpdating] = useState(false)
    const [formData, setFormData] = useState<UpdateMedicalRecordForm>({
        diagnosis: '',
        treatment: '',
        notes: '',
        record_date: ''
    })

    // Fetch medical record details when modal opens
    useEffect(() => {
        if (isOpen && medicalRecord) {
            setFormData({
                diagnosis: medicalRecord.diagnosis || '',
                treatment: medicalRecord.treatment || '',
                notes: medicalRecord.notes || '',
                record_date: medicalRecord.record_date ? new Date(medicalRecord.record_date).toISOString().split('T')[0] : ''
            })
        }
    }, [isOpen, medicalRecord])

    const handleInputChange = (field: keyof UpdateMedicalRecordForm, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.diagnosis.trim()) {
            toast.error('Diagnosis is required')
            return
        }

        if (!medicalRecord) return

        try {
            setIsUpdating(true)
            const token = localStorage.getItem('token')

            const updateData = {
                diagnosis: formData.diagnosis,
                treatment: formData.treatment,
                notes: formData.notes,
                date_recorded: formData.record_date
            }

            const response = await fetch(`${API_BASE_URL}/updatemedicalrecord/${medicalRecord.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(updateData)
            })

            if (response.ok) {
                const data = await response.json()
                if (data.isSuccess) {
                    toast.success('Medical record updated successfully')
                    onUpdate()
                    onClose()
                } else {
                    throw new Error(data.message || 'Failed to update medical record')
                }
            } else {
                const errorData = await response.json()
                throw new Error(errorData.message || 'Failed to update medical record')
            }
        } catch (error: unknown) {
            console.error('Error updating medical record:', error)
            toast.error(error instanceof Error ? error.message : 'Error updating medical record')
        } finally {
            setIsUpdating(false)
        }
    }

    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A'
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    }

    if (!medicalRecord) return null

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-5xl">
                <DialogHeader className="border-b pb-4 pr-8">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <DialogTitle className="text-xl">Update medical record</DialogTitle>
                            <DialogDescription className="mt-1">
                                Review the clinical context and update the record for {medicalRecord.patient.full_name}.
                            </DialogDescription>
                        </div>
                        <div className="inline-flex w-fit items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700">
                            <ClipboardList className="h-4 w-4" aria-hidden="true" />
                            Record #{medicalRecord.id}
                        </div>
                    </div>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-5 pt-1">
                    <section className="grid gap-3 sm:grid-cols-2" aria-label="Patient and doctor">
                        <div className="rounded-xl border bg-white p-4">
                            <div className="flex items-center gap-3">
                                {getProfileImageUrl(medicalRecord.patient.profile_img) ? (
                                    <img
                                        src={getProfileImageUrl(medicalRecord.patient.profile_img) ?? undefined}
                                        alt=""
                                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                                        <User className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-gray-500">Patient · ID {medicalRecord.patient_id}</p>
                                    <h3 className="truncate font-semibold text-gray-900">{medicalRecord.patient.full_name}</h3>
                                    <p className="text-sm text-gray-600">{medicalRecord.patient.age} years · {medicalRecord.patient.gender}</p>
                                </div>
                            </div>
                            <div className="mt-4 grid gap-2 border-t pt-3 text-sm text-gray-600">
                                <p className="flex min-w-0 items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" /><span className="truncate">{medicalRecord.patient.email || 'No email recorded'}</span></p>
                                <p className="flex min-w-0 items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" /><span className="truncate">{medicalRecord.patient.phone_number || 'No phone recorded'}</span></p>
                                <p className="flex min-w-0 items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" /><span>{medicalRecord.patient.address || 'No address recorded'}</span></p>
                            </div>
                        </div>

                        <div className="rounded-xl border bg-white p-4">
                            {medicalRecord.doctor ? (
                                <>
                                    <div className="flex items-center gap-3">
                                        {getProfileImageUrl(medicalRecord.doctor.profile_img) ? (
                                            <img
                                                src={getProfileImageUrl(medicalRecord.doctor.profile_img) ?? undefined}
                                                alt=""
                                                className="h-12 w-12 shrink-0 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                                <Stethoscope className="h-5 w-5" aria-hidden="true" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-xs font-medium text-gray-500">Doctor · ID {medicalRecord.doctor_id}</p>
                                            <h3 className="truncate font-semibold text-gray-900">{medicalRecord.doctor.doctor_name}</h3>
                                            <p className="text-sm text-gray-600">{medicalRecord.doctor.qualifications || 'Doctor'}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 grid gap-2 border-t pt-3 text-sm text-gray-600">
                                        <p className="flex min-w-0 items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" /><span className="truncate">{medicalRecord.doctor.email}</span></p>
                                        <p>{medicalRecord.doctor.years_of_experience} years of experience</p>
                                        <p>Consultation fee: ₱{medicalRecord.doctor.consultation_fee}</p>
                                    </div>
                                </>
                            ) : (
                                <div className="flex h-full min-h-28 items-center gap-3 text-sm text-gray-500">
                                    <Stethoscope className="h-5 w-5" aria-hidden="true" />
                                    No doctor information available
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-4" aria-label="Record details">
                        <div>
                            <p className="text-gray-500">Appointment</p>
                            <p className="mt-1 font-medium text-gray-900">{medicalRecord.appointment_id || 'Not linked'}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Created</p>
                            <p className="mt-1 font-medium text-gray-900">{formatDate(medicalRecord.created_at)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Last updated</p>
                            <p className="mt-1 font-medium text-gray-900">{formatDate(medicalRecord.updated_at)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Follow-up</p>
                            <p className={`mt-1 font-medium ${medicalRecord.follow_up_required ? 'text-green-700' : 'text-gray-700'}`}>
                                {medicalRecord.follow_up_required ? 'Required' : 'Not required'}
                            </p>
                        </div>
                    </section>

                    <section className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5">
                        <div className="mb-4">
                            <h3 className="font-semibold text-gray-900">Update clinical information</h3>
                            <p className="mt-1 text-sm text-gray-600">Fields marked with * are required. Changes are saved to this medical record.</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="diagnosis" className="mb-2 block text-sm font-medium text-gray-700">Diagnosis *</label>
                                <Textarea
                                    id="diagnosis"
                                    value={formData.diagnosis}
                                    onChange={(e) => handleInputChange('diagnosis', e.target.value)}
                                    placeholder="Enter diagnosis..."
                                    className="min-h-28 bg-white"
                                    required
                                />
                            </div>
                            <div>
                                <label htmlFor="treatment" className="mb-2 block text-sm font-medium text-gray-700">Treatment</label>
                                <Textarea
                                    id="treatment"
                                    value={formData.treatment}
                                    onChange={(e) => handleInputChange('treatment', e.target.value)}
                                    placeholder="Enter treatment details..."
                                    className="min-h-28 bg-white"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="notes" className="mb-2 block text-sm font-medium text-gray-700">Additional notes</label>
                                <Textarea
                                    id="notes"
                                    value={formData.notes}
                                    onChange={(e) => handleInputChange('notes', e.target.value)}
                                    placeholder="Add relevant notes..."
                                    className="min-h-24 bg-white"
                                />
                            </div>
                            <div className="sm:max-w-xs">
                                <label htmlFor="record_date" className="mb-2 block text-sm font-medium text-gray-700">Record date</label>
                                <div className="relative">
                                    <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                                    <Input
                                        id="record_date"
                                        type="date"
                                        value={formData.record_date}
                                        onChange={(e) => handleInputChange('record_date', e.target.value)}
                                        className="bg-white pl-9"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-xl border p-4 sm:p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <HeartPulse className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                            <div>
                                <h3 className="font-semibold text-gray-900">Clinical context</h3>
                                <p className="text-sm text-gray-500">Reference information from the original record · read-only</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                                { label: 'Blood pressure', value: medicalRecord.blood_pressure },
                                { label: 'Temperature', value: medicalRecord.temperature },
                                { label: 'Heart rate', value: medicalRecord.heart_rate },
                                { label: 'Weight', value: medicalRecord.weight },
                            ].map(({ label, value }) => (
                                <div key={label} className="rounded-lg bg-gray-50 px-3 py-3">
                                    <p className="text-xs text-gray-500">{label}</p>
                                    <p className="mt-1 font-medium text-gray-900">{value || 'Not recorded'}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border p-3">
                                <p className="text-sm font-medium text-gray-700">Chief complaint</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{medicalRecord.chief_complaint || 'Not recorded'}</p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="text-sm font-medium text-gray-700">Treatment plan</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{medicalRecord.treatment_plan || 'Not recorded'}</p>
                            </div>
                            <div className="rounded-lg border p-3 sm:col-span-2">
                                <p className="text-sm font-medium text-gray-700">Prescription</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{medicalRecord.prescription || 'Not recorded'}</p>
                            </div>
                        </div>
                    </section>

                    <DialogFooter className="border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isUpdating}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-indigo-600 hover:bg-indigo-700"
                            disabled={isUpdating}
                        >
                            {isUpdating ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <Save className="h-4 w-4 mr-2" />
                                    Update Medical Record
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default EditMedicalRecordModal