// components/EditMedicalRecordModal.tsx
import React, { useState, useEffect } from 'react'
import { Save, Loader2, User, Stethoscope } from 'lucide-react'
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
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import API_BASE_URL from '@/utils/api'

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
    medicalRecord: MedicalRecord | null | any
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
        } catch (error: any) {
            console.error('Error updating medical record:', error)
            toast.error(error.message || 'Error updating medical record')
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
            <DialogContent className="min-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Update Medical Record</DialogTitle>
                    <DialogDescription>
                        Edit medical record for {medicalRecord.patient.full_name}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Patient Information */}
                        <Card className="lg:col-span-1">
                            <CardHeader>
                                <CardTitle className="text-lg">Patient Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-3 mb-4">
                                    {medicalRecord.patient.profile_img ? (
                                        <img
                                            src={medicalRecord.patient.profile_img}
                                            alt={medicalRecord.patient.full_name}
                                            className="w-12 h-12 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                                            <User className="h-6 w-6 text-gray-500" />
                                        </div>
                                    )}
                                    <div>
                                        <h4 className="font-semibold text-gray-900">{medicalRecord.patient.full_name}</h4>
                                        <p className="text-sm text-gray-600">{medicalRecord.patient.age}y • {medicalRecord.patient.gender}</p>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Patient ID</label>
                                    <p className="text-gray-900">{medicalRecord.patient_id}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Email</label>
                                    <p className="text-gray-900">{medicalRecord.patient.email}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Phone</label>
                                    <p className="text-gray-900">{medicalRecord.patient.phone_number}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Address</label>
                                    <p className="text-gray-900 text-sm">{medicalRecord.patient.address}</p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Doctor Information */}
                        <Card className="lg:col-span-1">
                            <CardHeader>
                                <CardTitle className="text-lg">Doctor Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {medicalRecord.doctor ? (
                                    <>
                                        <div className="flex items-center gap-3 mb-4">
                                            {medicalRecord.doctor.profile_img ? (
                                                <img
                                                    src={medicalRecord.doctor.profile_img}
                                                    alt={medicalRecord.doctor.doctor_name}
                                                    className="w-12 h-12 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                                                    <Stethoscope className="h-6 w-6 text-blue-600" />
                                                </div>
                                            )}
                                            <div>
                                                <h4 className="font-semibold text-gray-900">{medicalRecord.doctor.doctor_name}</h4>
                                                <p className="text-sm text-gray-600">{medicalRecord.doctor.qualifications}</p>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium text-gray-600">Doctor ID</label>
                                            <p className="text-gray-900">{medicalRecord.doctor_id}</p>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium text-gray-600">Email</label>
                                            <p className="text-gray-900">{medicalRecord.doctor.email}</p>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium text-gray-600">Experience</label>
                                            <p className="text-gray-900">{medicalRecord.doctor.years_of_experience} years</p>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium text-gray-600">Consultation Fee</label>
                                            <p className="text-gray-900">₱{medicalRecord.doctor.consultation_fee}</p>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-gray-500 text-sm">No doctor information available</p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Appointment Information */}
                        <Card className="lg:col-span-1">
                            <CardHeader>
                                <CardTitle className="text-lg">Appointment Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-600">Appointment ID</label>
                                    <p className="text-gray-900">{medicalRecord.appointment_id || 'N/A'}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Record Created</label>
                                    <p className="text-gray-900">{formatDate(medicalRecord.created_at)}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Last Updated</label>
                                    <p className="text-gray-900">{formatDate(medicalRecord.updated_at)}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-600">Follow Up Required</label>
                                    <p className={`font-medium ${medicalRecord.follow_up_required
                                        ? 'text-green-600'
                                        : 'text-gray-600'
                                        }`}>
                                        {medicalRecord.follow_up_required ? 'Yes' : 'No'}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Vital Signs (Read-only) */}
                        <Card className="lg:col-span-3">
                            <CardHeader>
                                <CardTitle className="text-lg">Vital Signs</CardTitle>
                                <CardDescription>
                                    Recorded during the appointment (read-only)
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Blood Pressure</label>
                                        <p className="text-gray-900">{medicalRecord.blood_pressure || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Temperature</label>
                                        <p className="text-gray-900">{medicalRecord.temperature || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Heart Rate</label>
                                        <p className="text-gray-900">{medicalRecord.heart_rate || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Weight</label>
                                        <p className="text-gray-900">{medicalRecord.weight || 'N/A'}</p>
                                    </div>
                                </div>

                                {medicalRecord.chief_complaint && (
                                    <div className="mt-4">
                                        <label className="text-sm font-medium text-gray-600">Chief Complaint</label>
                                        <p className="text-gray-900 mt-1">{medicalRecord.chief_complaint}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Editable Medical Information */}
                        <Card className="lg:col-span-3">
                            <CardHeader>
                                <CardTitle className="text-lg">Medical Information</CardTitle>
                                <CardDescription>
                                    Update the diagnosis, treatment, and notes for this medical record
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Diagnosis */}
                                <div>
                                    <label htmlFor="diagnosis" className="block text-sm font-medium text-gray-700 mb-2">
                                        Diagnosis *
                                    </label>
                                    <Textarea
                                        id="diagnosis"
                                        value={formData.diagnosis}
                                        onChange={(e) => handleInputChange('diagnosis', e.target.value)}
                                        placeholder="Enter diagnosis..."
                                        className="min-h-[100px]"
                                        required
                                    />
                                </div>

                                {/* Treatment */}
                                <div>
                                    <label htmlFor="treatment" className="block text-sm font-medium text-gray-700 mb-2">
                                        Treatment
                                    </label>
                                    <Textarea
                                        id="treatment"
                                        value={formData.treatment}
                                        onChange={(e) => handleInputChange('treatment', e.target.value)}
                                        placeholder="Enter treatment details..."
                                        className="min-h-[100px]"
                                    />
                                </div>

                                {/* Treatment Plan (Read-only) */}
                                {medicalRecord.treatment_plan && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Treatment Plan (Read-only)
                                        </label>
                                        <div className="p-3 bg-gray-50 rounded-md border">
                                            <p className="text-gray-900">{medicalRecord.treatment_plan}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Prescription (Read-only) */}
                                {medicalRecord.prescription && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Prescription (Read-only)
                                        </label>
                                        <div className="p-3 bg-gray-50 rounded-md border">
                                            <p className="text-gray-900">{medicalRecord.prescription}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Notes */}
                                <div>
                                    <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                                        Additional Notes
                                    </label>
                                    <Textarea
                                        id="notes"
                                        value={formData.notes}
                                        onChange={(e) => handleInputChange('notes', e.target.value)}
                                        placeholder="Enter additional notes..."
                                        className="min-h-[80px]"
                                    />
                                </div>

                                {/* Record Date */}
                                <div>
                                    <label htmlFor="record_date" className="block text-sm font-medium text-gray-700 mb-2">
                                        Record Date
                                    </label>
                                    <Input
                                        id="record_date"
                                        type="date"
                                        value={formData.record_date}
                                        onChange={(e) => handleInputChange('record_date', e.target.value)}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Action Buttons */}
                    <DialogFooter className="flex gap-2 sm:gap-0 mt-6 pt-6 border-t border-gray-200">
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