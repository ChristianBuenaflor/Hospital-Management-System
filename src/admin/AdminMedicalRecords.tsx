import { useState, useEffect, useCallback } from 'react'
import { CalendarDays, ClipboardList, FileText, HeartPulse, Mail, MapPin, Phone, Search, Plus, Eye, Edit, Archive, User, Stethoscope } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import API_BASE_URL from '@/utils/api'
import { getProfileImageUrl } from '@/utils/profileImage'
import { AdminTableActionMenu } from './components/AdminTableActionMenu'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import EditMedicalRecordModal from './components/EditMedicalRecordModal'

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

interface ApiResponse {
    isSuccess: boolean
    message: string
    data: MedicalRecord[]
    pagination: {
        current_page: number
        per_page: string
        total: number
        last_page: number
        has_more_pages: boolean
    }
}

interface PaginationInfo {
    current_page: number
    per_page: string
    total: number
    last_page: number
    has_more_pages: boolean
}

const AdminMedicalRecords = () => {
    const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [pagination, setPagination] = useState<PaginationInfo>({
        current_page: 1,
        per_page: "10",
        total: 0,
        last_page: 1,
        has_more_pages: false,
    })
    const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null)
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)

    // Debounced fetch function
    const fetchMedicalRecords = useCallback(async (search = '', page = 1) => {
        try {
            setLoading(true)
            const token = localStorage.getItem('token')
            const params = new URLSearchParams({
                search,
                page: page.toString(),
                per_page: '10',
            })

            const response = await fetch(`${API_BASE_URL}/getmedicalrecords?${params}`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            })

            const data: ApiResponse = await response.json()

            if (data.isSuccess && data.data) {
                setMedicalRecords(data.data)
                setPagination(data.pagination)
                if (data.data.length === 0 && search) {
                    toast.info('No medical records found with current filters')
                }
            } else {
                toast.error('Failed to fetch medical records')
                setMedicalRecords([])
            }
        } catch (error) {
            console.error('Error fetching medical records:', error)
            toast.error('Failed to load medical records')
            setMedicalRecords([])
        } finally {
            setLoading(false)
        }
    }, [])

    // Real-time search with debouncing
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchMedicalRecords(searchTerm, 1)
        }, 500) // 500ms debounce

        return () => clearTimeout(timeoutId)
    }, [searchTerm, fetchMedicalRecords])

    const handleSearchChange = (value: string) => {
        setSearchTerm(value)
        // Reset to first page when searching
        setPagination(prev => ({ ...prev, current_page: 1 }))
    }

    const handleClearFilters = () => {
        setSearchTerm('')
        toast.info('Filters cleared')
    }

    const handleViewRecord = (record: MedicalRecord) => {
        setSelectedRecord(record)
        setIsViewDialogOpen(true)
    }

    const handleEditRecord = (record: MedicalRecord) => {
        setSelectedRecord(record)
        setIsEditDialogOpen(true)
    }

    const handleArchiveRecord = async (record: MedicalRecord) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')

            const archivePromise = fetch(`${API_BASE_URL}/deletemedicalrecord/${record.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
            }).then(async (response) => {
                const data = await response.json()
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to archive medical record')
                }
                return data
            })

            toast.promise(archivePromise, {
                loading: 'Archiving medical record...',
                success: () => {
                    fetchMedicalRecords(searchTerm, pagination.current_page)
                    setIsArchiveDialogOpen(false)
                    setSelectedRecord(null)
                    return 'Medical record archived successfully!'
                },
                error: (error: any) => error.message || 'Failed to archive medical record'
            })

        } catch (error) {
            console.error('Error archiving medical record:', error)
            toast.error('Error archiving medical record. Please try again.')
        } finally {
            setIsProcessing(false)
        }
    }

    const openArchiveDialog = (record: MedicalRecord) => {
        setSelectedRecord(record)
        setIsArchiveDialogOpen(true)
    }

    const closeArchiveDialog = () => {
        setIsArchiveDialogOpen(false)
        setSelectedRecord(null)
    }

    const handlePageChange = (newPage: number) => {
        fetchMedicalRecords(searchTerm, newPage)
    }

    const handleUpdateSuccess = () => {
        fetchMedicalRecords(searchTerm, pagination.current_page)
    }

    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A'
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        })
    }

    const getFollowUpBadge = (followUpRequired: number) => {
        return followUpRequired ? (
            <Badge className="bg-green-50 text-green-700 border-green-200">Required</Badge>
        ) : (
            <Badge className="bg-gray-50 text-gray-600 border-gray-200">Not Required</Badge>
        )
    }

    if (loading) {
        return (
            <div className="p-8 flex justify-center items-center min-h-64">
                <div className="text-lg">Loading medical records...</div>
            </div>
        )
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold">Medical Records Management</h1>
                <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Search medical records..."
                                value={searchTerm}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                className="w-64 pl-10"
                            />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleClearFilters}
                            disabled={!searchTerm}
                        >
                            Clear
                        </Button>
                    </div>
                    <Button
                        className="bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setIsCreateDialogOpen(true)}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        New Record
                    </Button>
                </div>
            </div>

            {/* Active Filters Display */}
            {searchTerm && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 text-sm text-blue-800">
                        <span className="font-medium">Active filters:</span>
                        <Badge variant="outline" className="bg-white">
                            Search: "{searchTerm}"
                        </Badge>
                        <span className="text-blue-600 ml-2">
                            • Results update automatically as you type
                        </span>
                    </div>
                </div>
            )}

            {medicalRecords.length === 0 ? (
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">No medical records found.</p>
                    {searchTerm && (
                        <Button
                            onClick={handleClearFilters}
                            variant="outline"
                            className="mt-2"
                        >
                            Clear filters
                        </Button>
                    )}
                </div>
            ) : (
                <>
                    <div className="bg-white rounded-lg border overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Patient</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Doctor</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Diagnosis</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Treatment</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Record Date</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Follow Up</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {medicalRecords.map((record) => {
                                        const patientImageUrl = getProfileImageUrl(record.patient.profile_img)
                                        const doctorImageUrl = getProfileImageUrl(record.doctor?.profile_img)

                                        return (
                                            <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {patientImageUrl ? (
                                                            <img
                                                                src={patientImageUrl}
                                                                alt={record.patient.full_name}
                                                                className="w-10 h-10 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                                <span className="text-sm font-medium text-gray-600">
                                                                    {record.patient.full_name.split(' ').map(n => n[0]).join('')}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="font-medium text-gray-900 block">
                                                                {record.patient.full_name}
                                                            </span>
                                                            <span className="text-sm text-gray-500">
                                                                {record.patient.age} yrs • {record.patient.gender}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3 text-gray-700">
                                                        {doctorImageUrl ? (
                                                            <img
                                                                src={doctorImageUrl}
                                                                alt={record.doctor?.doctor_name}
                                                                className="h-10 w-10 shrink-0 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                                                <Stethoscope size={16} aria-hidden="true" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="block">{record.doctor?.doctor_name || 'N/A'}</span>
                                                            <span className="text-sm text-gray-500">
                                                                {record.doctor?.qualifications || 'N/A'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700 max-w-xs">
                                                        {record.diagnosis || 'No diagnosis'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700 max-w-xs">
                                                        {record.treatment || 'No treatment'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700">
                                                        {formatDate(record.record_date)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {getFollowUpBadge(record.follow_up_required)}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <AdminTableActionMenu ariaLabel={`Actions for medical record ${record.id}`}>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-indigo-700 hover:bg-indigo-50"
                                                            onClick={() => handleViewRecord(record)}
                                                        >
                                                            <Eye size={16} aria-hidden="true" />
                                                            View record
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-indigo-700 hover:bg-indigo-50"
                                                            onClick={() => handleEditRecord(record)}
                                                        >
                                                            <Edit size={16} aria-hidden="true" />
                                                            Edit record
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-rose-700 hover:bg-rose-50"
                                                            onClick={() => openArchiveDialog(record)}
                                                            disabled={isProcessing}
                                                        >
                                                            <Archive size={16} aria-hidden="true" />
                                                            Archive record
                                                        </Button>
                                                    </AdminTableActionMenu>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination */}
                    {pagination.last_page > 1 && (
                        <div className="flex justify-between items-center mt-4">
                            <div className="text-sm text-gray-600">
                                Showing {(pagination.current_page - 1) * parseInt(pagination.per_page) + 1} to{' '}
                                {Math.min(pagination.current_page * parseInt(pagination.per_page), pagination.total)} of{' '}
                                {pagination.total} results
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={pagination.current_page === 1}
                                    onClick={() => handlePageChange(pagination.current_page - 1)}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={pagination.current_page === pagination.last_page}
                                    onClick={() => handlePageChange(pagination.current_page + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* View Record Dialog */}
            <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader className="pr-8">
                        <DialogTitle>Medical record details</DialogTitle>
                        <DialogDescription>
                            Patient information and clinical notes for this visit.
                        </DialogDescription>
                    </DialogHeader>

                    {selectedRecord && (
                        <div className="space-y-4">
                            <section className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-medium text-indigo-700">Record reference</p>
                                    <p className="mt-1 text-lg font-semibold text-slate-900">#{selectedRecord.id}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex items-center gap-2 text-sm text-slate-700">
                                        <CalendarDays className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                                        <span>{formatDate(selectedRecord.record_date)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-slate-700">
                                        <ClipboardList className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                                        Follow-up {getFollowUpBadge(selectedRecord.follow_up_required)}
                                    </div>
                                </div>
                            </section>

                            <div className="grid gap-4 md:grid-cols-2">
                                <section className="rounded-xl border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Patient</h3>
                                    <div className="mt-3 flex items-center gap-3">
                                        {selectedRecord.patient.profile_img ? (
                                            <img
                                                src={getProfileImageUrl(selectedRecord.patient.profile_img) || undefined}
                                                alt={selectedRecord.patient.full_name}
                                                className="h-14 w-14 shrink-0 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                                                <User className="h-6 w-6" aria-hidden="true" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-slate-900">{selectedRecord.patient.full_name}</p>
                                            <p className="mt-0.5 text-sm text-slate-600">
                                                {selectedRecord.patient.age} years
                                                {selectedRecord.patient.gender ? ` · ${selectedRecord.patient.gender}` : ''}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                                        <p className="flex min-w-0 items-center gap-2 text-slate-700">
                                            <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                            <span className="break-all">{selectedRecord.patient.email || 'Email unavailable'}</span>
                                        </p>
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <Phone className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                            {selectedRecord.patient.phone_number || 'Phone unavailable'}
                                        </p>
                                        <p className="flex items-start gap-2 text-slate-700">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                            <span>{selectedRecord.patient.address || 'Address unavailable'}</span>
                                        </p>
                                    </div>
                                </section>

                                <section className="rounded-xl border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Doctor</h3>
                                    {selectedRecord.doctor ? (
                                        <>
                                            <div className="mt-3 flex items-center gap-3">
                                                {selectedRecord.doctor.profile_img ? (
                                                    <img
                                                        src={getProfileImageUrl(selectedRecord.doctor.profile_img) || undefined}
                                                        alt={selectedRecord.doctor.doctor_name}
                                                        className="h-14 w-14 shrink-0 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                                                        <Stethoscope className="h-6 w-6" aria-hidden="true" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-slate-900">{selectedRecord.doctor.doctor_name}</p>
                                                    <p className="mt-0.5 text-sm text-slate-600">{selectedRecord.doctor.qualifications || 'Specialty unavailable'}</p>
                                                </div>
                                            </div>
                                            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3 text-sm">
                                                <div className="min-w-0">
                                                    <p className="text-xs text-slate-500">Email</p>
                                                    <p className="mt-0.5 break-all text-slate-800">{selectedRecord.doctor.email || 'Unavailable'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">Experience</p>
                                                    <p className="mt-0.5 text-slate-800">{selectedRecord.doctor.years_of_experience} years</p>
                                                </div>
                                                <div className="col-span-2 min-w-0">
                                                    <p className="text-xs text-slate-500">University</p>
                                                    <p className="mt-0.5 text-slate-800">{selectedRecord.doctor.university_graduated || 'Not provided'}</p>
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-xs text-slate-500">Consultation fee</p>
                                                    <p className="mt-0.5 font-medium text-slate-800">₱{selectedRecord.doctor.consultation_fee}</p>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No doctor information is linked to this record.</p>
                                    )}
                                </section>
                            </div>

                            <section className="rounded-xl border border-slate-200 p-4">
                                <div className="flex items-center gap-2">
                                    <HeartPulse className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                                    <h3 className="text-sm font-semibold text-slate-900">Vital signs</h3>
                                </div>
                                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {[
                                        { label: 'Blood pressure', value: selectedRecord.blood_pressure },
                                        { label: 'Temperature', value: selectedRecord.temperature },
                                        { label: 'Heart rate', value: selectedRecord.heart_rate },
                                        { label: 'Weight', value: selectedRecord.weight },
                                    ].map(item => (
                                        <div key={item.label} className="rounded-lg bg-slate-50 p-3">
                                            <p className="text-xs font-medium text-slate-500">{item.label}</p>
                                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                                                {item.value || 'Not recorded'}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="rounded-xl border border-slate-200 p-4">
                                <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                                    <h3 className="text-sm font-semibold text-slate-900">Clinical details</h3>
                                </div>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    {[
                                        { label: 'Chief complaint', value: selectedRecord.chief_complaint },
                                        { label: 'Diagnosis', value: selectedRecord.diagnosis },
                                        { label: 'Treatment', value: selectedRecord.treatment },
                                        { label: 'Treatment plan', value: selectedRecord.treatment_plan },
                                        { label: 'Prescription', value: selectedRecord.prescription },
                                        { label: 'Notes', value: selectedRecord.notes },
                                    ].map(item => (
                                        <div key={item.label} className="rounded-lg bg-slate-50 p-3">
                                            <p className="text-xs font-medium text-slate-500">{item.label}</p>
                                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-slate-800">
                                                {item.value || 'Not recorded'}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
                                <div>
                                    <p className="text-xs font-medium text-slate-500">Record date</p>
                                    <p className="mt-1 text-sm font-medium text-slate-800">{formatDate(selectedRecord.record_date)}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500">Follow-up</p>
                                    <p className="mt-1 text-sm font-medium text-slate-800">
                                        {selectedRecord.follow_up_required ? 'Required' : 'Not required'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500">Appointment</p>
                                    <p className="mt-1 text-sm font-medium text-slate-800">
                                        {selectedRecord.appointment_id ? `#${selectedRecord.appointment_id}` : 'Not linked'}
                                    </p>
                                </div>
                            </section>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Edit Record Dialog */}
            <EditMedicalRecordModal
                isOpen={isEditDialogOpen}
                onClose={() => setIsEditDialogOpen(false)}
                medicalRecord={selectedRecord}
                onUpdate={handleUpdateSuccess}
            />

            {/* Archive Confirmation Dialog */}
            <Dialog open={isArchiveDialogOpen} onOpenChange={closeArchiveDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Archive Medical Record</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to archive this medical record?
                            This action can be reversed by an administrator.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={closeArchiveDialog}
                            className="flex-1"
                            disabled={isProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => selectedRecord && handleArchiveRecord(selectedRecord)}
                            className="flex-1"
                            disabled={isProcessing}
                        >
                            {isProcessing ? 'Archiving...' : 'Archive Record'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create Record Dialog - Placeholder */}
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create New Medical Record</DialogTitle>
                        <DialogDescription>
                            Add a new medical record for a patient.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-gray-500 text-center">
                            Create medical record form would go here...
                        </p>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsCreateDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="bg-indigo-600 hover:bg-indigo-700"
                            onClick={() => {
                                setIsCreateDialogOpen(false)
                                toast.info('Create medical record functionality would be implemented here')
                            }}
                        >
                            Create Record
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AdminMedicalRecords