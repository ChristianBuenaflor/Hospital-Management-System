// src/components/DoctorAppointments.tsx
import { useState, useEffect, useCallback } from 'react'
import { Calendar, CalendarDays, Check, Clock, Eye, Mail, Phone, Search, User, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import API_BASE_URL from '@/utils/api'
import { getProfileImageUrl } from '@/utils/profileImage'

interface Patient {
    id: number
    patient_name: string
    email: string
    phone_number?: string
    profile_img?: string
    age?: number
    gender?: string
}

interface Appointment {
    id: number
    appointment_no: string
    patient_id: number
    doctor_id: number
    appointment_date: string
    appointment_time: string
    reason_for_visit: string
    notes: string | null
    status: string
    is_archived: number
    created_at: string
    updated_at: string
    patient: Patient
    cancellation_reason?: string | null
    rejection_reason?: string | null
    requested_appointment_date?: string | null
    requested_appointment_time?: string | null
}

interface ApiResponse {
    isSuccess: boolean
    message: string
    data: Appointment[]
    pagination: {
        current_page: number
        per_page: number
        total: number
        last_page: number
        has_more_pages: boolean
    }
}

const STATUS_FILTERS = [
    { value: '', label: 'All Appointments', key: 'all' },
    { value: 'Pending', label: 'Pending', key: 'Pending' },
    { value: 'Approved', label: 'Approved', key: 'Approved' },
    { value: 'Reschedule Pending', label: 'Reschedule Pending', key: 'Reschedule Pending' },
    { value: 'Completed', label: 'Completed', key: 'Completed' },
    { value: 'Cancelled', label: 'Cancelled', key: 'Cancelled' },
    { value: 'Rejected', label: 'Rejected', key: 'Rejected' },
]

const AppointmentsTab = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [dateFilter, setDateFilter] = useState('')
    const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
    const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false)
    const [rejectionReason, setRejectionReason] = useState('')
    const [isProcessing, setIsProcessing] = useState(false)
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: 5,
        total: 0,
        last_page: 1,
        has_more_pages: false
    })

    // Debounced search function
    const fetchAppointments = useCallback(async (search: string = '', status: string = '', page: number = 1, date: string = '') => {
        try {
            setIsLoading(true)
            const token = localStorage.getItem('token')

            // Build query parameters for GET request
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            if (status) params.append('status', status)
            if (date) params.append('appointment_date', date)
            params.append('page', page.toString())
            params.append('per_page', '5')

            const response = await fetch(`${API_BASE_URL}/getmydoctorappointments?${params.toString()}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
            })

            if (response.ok) {
                const data: ApiResponse = await response.json()
                if (data.isSuccess) {
                    setAppointments(data.data || [])
                    setPagination(data.pagination)
                    if (status) {
                        setStatusCounts(previous => ({
                            ...previous,
                            [status]: data.pagination.total,
                        }))
                    } else {
                        const pageCounts = Object.fromEntries(STATUS_FILTERS.slice(1).map(({ key }) => [
                            key,
                            data.data.filter(appointment => appointment.status.toLowerCase() === key.toLowerCase()).length,
                        ]))
                        setStatusCounts({ all: data.pagination.total, ...pageCounts })
                    }
                } else {
                    console.error('API returned error:', data.message)
                    setAppointments([])
                    toast.error(data.message || 'Failed to load appointments')
                }
            } else {
                console.error('Failed to fetch appointments, status:', response.status)
                setAppointments([])
                toast.error('Failed to load appointments')
            }
        } catch (error) {
            console.error('Error fetching appointments:', error)
            setAppointments([])
            toast.error('Error loading appointments')
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Initial load and when filters change
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchAppointments(searchTerm, statusFilter, 1, dateFilter)
        }, 500) // 500ms debounce

        return () => clearTimeout(timeoutId)
    }, [searchTerm, statusFilter, dateFilter, fetchAppointments])

    // Handle page changes
    const handlePageChange = (page: number) => {
        fetchAppointments(searchTerm, statusFilter, page, dateFilter)
    }

    const handleSearchChange = (value: string) => {
        setSearchTerm(value)
        // Reset to first page when searching
        if (value !== searchTerm) {
            setPagination(prev => ({ ...prev, current_page: 1 }))
        }
    }

    const handleStatusFilterChange = (value: string) => {
        setStatusFilter(value)
        // Reset to first page when filtering
        setPagination(prev => ({ ...prev, current_page: 1 }))
    }

    const handleClearFilters = () => {
        setSearchTerm('')
        setStatusFilter('')
        setDateFilter('')
    }

    const formatDate = (dateString: string) => {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    }

    const formatTime = (timeString: string) => {
        const [hours, minutes] = timeString.split(':')
        const hour = parseInt(hours)
        const ampm = hour >= 12 ? 'PM' : 'AM'
        const formattedHour = hour % 12 || 12
        return `${formattedHour}:${minutes} ${ampm}`
    }

    const refreshAppointments = async () => {
        await fetchAppointments(searchTerm, statusFilter, pagination.current_page, dateFilter)
    }

    const handleApprove = async (appointmentId: number) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/approveappointment/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            })
            const data = await response.json()
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to approve appointment')
            }
            toast.success('Appointment approved successfully!')
            setIsApproveDialogOpen(false)
            setSelectedAppointment(null)
            await refreshAppointments()
        } catch (error: unknown) {
            console.error('Error approving appointment:', error)
            toast.error(error instanceof Error ? error.message : 'Error approving appointment')
        } finally {
            setIsProcessing(false)
        }
    }

    const handleReject = async (appointmentId: number, reason: string) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/rejectappointment/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    rejection_reason: reason || 'No reason provided'
                }),
            })
            const data = await response.json()
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to reject appointment')
            }
            toast.success('Appointment rejected successfully!')
            setIsRejectDialogOpen(false)
            setRejectionReason('')
            setSelectedAppointment(null)
            await refreshAppointments()
        } catch (error: unknown) {
            console.error('Error rejecting appointment:', error)
            toast.error(error instanceof Error ? error.message : 'Error rejecting appointment')
        } finally {
            setIsProcessing(false)
        }
    }

    const handleMarkAsPaid = async (appointmentId: number) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/markaspaid/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            })
            const data = await response.json()
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to mark appointment as paid')
            }
            toast.success('Appointment marked as paid successfully!')
            setIsDetailsDialogOpen(false)
            await refreshAppointments()
        } catch (error: unknown) {
            console.error('Error marking appointment as paid:', error)
            toast.error(error instanceof Error ? error.message : 'Error marking appointment as paid')
        } finally {
            setIsProcessing(false)
        }
    }

    const openRejectDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment)
        setIsRejectDialogOpen(true)
    }

    const closeRejectDialog = () => {
        setIsRejectDialogOpen(false)
        setRejectionReason('')
        setSelectedAppointment(null)
    }

    const getStatusBadge = (status: string) => {
        const colors: Record<string, string> = {
            pending: 'border-amber-200 bg-amber-50 text-amber-800',
            approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            'reschedule pending': 'border-violet-200 bg-violet-50 text-violet-800',
            completed: 'border-slate-200 bg-slate-100 text-slate-700',
            cancelled: 'border-rose-200 bg-rose-50 text-rose-800',
            rejected: 'border-rose-200 bg-rose-50 text-rose-800',
            paid: 'border-indigo-200 bg-indigo-50 text-indigo-800',
        }
        return (
            <Badge variant="outline" className={colors[status.toLowerCase()] || 'border-gray-200 bg-gray-50 text-gray-700'}>
                {status}
            </Badge>
        )
    }

    const canMarkAsPaid = (status: string) => {
        return status === 'Approved'
    }

    const visibleAppointments = appointments.filter((appointment) =>
        !dateFilter || appointment.appointment_date.slice(0, 10) === dateFilter
    )

    const openApproveDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment)
        setIsApproveDialogOpen(true)
    }

    const openDetailsDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment)
        setIsDetailsDialogOpen(true)
    }

    // Generate page numbers for pagination
    const getPageNumbers = () => {
        const pages = []
        const totalPages = pagination.last_page
        const currentPage = pagination.current_page

        // Show up to 5 page numbers
        let startPage = Math.max(1, currentPage - 2)
        const endPage = Math.min(totalPages, startPage + 4)

        // Adjust if we're near the start
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4)
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i)
        }

        return pages
    }

    return (
        <div className="space-y-5 p-4 sm:p-6 lg:p-8">
            <header>
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">My Appointments</h1>
                <p className="mt-1 text-sm text-gray-600">Review patient visits and manage appointment requests.</p>
            </header>

            <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm" aria-label="Appointment filters">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                        <Input
                            type="search"
                            aria-label="Search patients or appointment numbers"
                            placeholder="Search patient name or appointment number"
                            value={searchTerm}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <div className="relative">
                        <Label htmlFor="appointment-date-filter" className="sr-only">Appointment date</Label>
                        <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                        <Input
                            id="appointment-date-filter"
                            type="date"
                            value={dateFilter}
                            onChange={(e) => {
                                setDateFilter(e.target.value)
                                setPagination(prev => ({ ...prev, current_page: 1 }))
                            }}
                            className="pl-9"
                        />
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClearFilters}
                        disabled={!searchTerm && !statusFilter && !dateFilter}
                    >
                        Clear filters
                    </Button>
                </div>

                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter appointments by status">
                    {STATUS_FILTERS.map(({ value, label, key }) => {
                        const selected = statusFilter === value
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => handleStatusFilterChange(value)}
                                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                                    selected
                                        ? 'border-indigo-600 bg-indigo-600 text-white'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
                                }`}
                            >
                                {label}
                                <span className={`rounded-full px-1.5 py-0.5 text-xs ${
                                    selected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                                }`}>
                                    {statusCounts[key] ?? 0}
                                </span>
                            </button>
                        )
                    })}
                </div>
            </section>

            <section className="space-y-3" aria-label="Appointments">
                {isLoading ? (
                    <div className="rounded-xl border bg-white py-12 text-center">
                        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                        <p className="mt-3 text-sm text-gray-600">Loading appointments...</p>
                    </div>
                ) : visibleAppointments.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-white px-6 py-12 text-center">
                        <Calendar className="mx-auto h-10 w-10 text-gray-400" aria-hidden="true" />
                        <h2 className="mt-3 font-semibold text-gray-900">No appointments found</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            {searchTerm || statusFilter || dateFilter
                                ? 'Try changing or clearing your filters.'
                                : "You don't have any appointments yet."}
                        </p>
                    </div>
                ) : (
                    visibleAppointments.map((appointment) => {
                        const status = appointment.status.toLowerCase()
                        const isPending = status === 'pending'
                        const isApproved = status === 'approved'
                        const isReschedulePending = status === 'reschedule pending'
                        const needsAttention = isPending || isReschedulePending
                        const profileImage = getProfileImageUrl(appointment.patient.profile_img)
                        const reason = status === 'cancelled'
                            ? appointment.cancellation_reason
                            : status === 'rejected'
                                ? appointment.rejection_reason
                                : null

                        return (
                            <article key={appointment.id} className="rounded-xl border border-gray-200 bg-white shadow-sm">
                                <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.8fr)]">
                                    <div className="min-w-0 space-y-4">
                                        <div className="flex items-start gap-3">
                                            {profileImage ? (
                                                <img
                                                    src={profileImage}
                                                    alt=""
                                                    className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-indigo-50"
                                                />
                                            ) : (
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                                    <User className="h-6 w-6" aria-hidden="true" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="font-semibold text-gray-900">{appointment.patient.patient_name}</h2>
                                                    {getStatusBadge(appointment.status)}
                                                </div>
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {appointment.patient.age ? `${appointment.patient.age} years` : null}
                                                    {appointment.patient.age && appointment.patient.gender ? ' · ' : ''}
                                                    {appointment.patient.gender || ''}
                                                    {!appointment.patient.age && !appointment.patient.gender ? 'Patient' : ''}
                                                </p>
                                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5">
                                                        <Mail className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                                                        <span className="break-all">{appointment.patient.email}</span>
                                                    </span>
                                                    {appointment.patient.phone_number && (
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Phone className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                                                            {appointment.patient.phone_number}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-2 text-xs font-medium text-gray-500">
                                                    Appointment #{appointment.appointment_no}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="rounded-lg bg-gray-50 p-3">
                                                <p className="text-xs font-medium text-gray-500">Reason for visit</p>
                                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                                    {appointment.reason_for_visit || 'Not provided'}
                                                </p>
                                            </div>
                                            <div className="rounded-lg bg-gray-50 p-3">
                                                <p className="text-xs font-medium text-gray-500">Additional notes</p>
                                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                                    {appointment.notes || 'No additional notes'}
                                                </p>
                                            </div>
                                        </div>

                                        {reason && (
                                            <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                                                <span className="font-medium">{status === 'rejected' ? 'Rejection reason: ' : 'Cancellation reason: '}</span>
                                                {reason}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-col justify-between gap-4 rounded-xl bg-gray-50 p-4">
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-sm font-semibold text-gray-900">Appointment schedule</p>
                                                {needsAttention && (
                                                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
                                                        {isReschedulePending ? 'Action needed' : 'Needs review'}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-3 space-y-2 text-sm text-gray-700">
                                                <p className="flex items-start gap-2">
                                                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                                                    <span>{formatDate(appointment.appointment_date)}</span>
                                                </p>
                                                <p className="flex items-center gap-2">
                                                    <Clock className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                                                    <span>{formatTime(appointment.appointment_time)}</span>
                                                </p>
                                                {isReschedulePending && (
                                                    <div className="mt-3 rounded-lg border border-violet-200 bg-white p-3">
                                                        <p className="text-xs font-semibold text-violet-800">Requested schedule</p>
                                                        {appointment.requested_appointment_date && appointment.requested_appointment_time ? (
                                                            <p className="mt-1 text-sm text-gray-700">
                                                                {formatDate(appointment.requested_appointment_date)} · {formatTime(appointment.requested_appointment_time)}
                                                            </p>
                                                        ) : (
                                                            <p className="mt-1 text-sm text-gray-600">The requested schedule is not available from the appointment data.</p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-2 border-t border-gray-200 pt-3">
                                            <div className="flex flex-wrap gap-2">
                                                <Button type="button" variant="outline" size="sm" onClick={() => openDetailsDialog(appointment)}>
                                                    <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                                    {status === 'completed' ? 'Consultation details' : 'View details'}
                                                </Button>
                                                {isPending && (
                                                    <>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            className="border-rose-200 text-rose-700 hover:bg-rose-50"
                                                            onClick={() => openRejectDialog(appointment)}
                                                            disabled={isProcessing}
                                                        >
                                                            <X className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                                            Reject
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            className="bg-emerald-600 hover:bg-emerald-700"
                                                            onClick={() => openApproveDialog(appointment)}
                                                            disabled={isProcessing}
                                                        >
                                                            <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                                            Approve
                                                        </Button>
                                                    </>
                                                )}
                                                {isApproved && (
                                                    <>
                                                        <Button type="button" variant="outline" size="sm" disabled title="Cancellation requests are not supported by the current API.">
                                                            Request cancellation
                                                        </Button>
                                                        <Button type="button" variant="outline" size="sm" disabled title="Completion updates are not supported by the current API.">
                                                            Mark as completed
                                                        </Button>
                                                    </>
                                                )}
                                                {isReschedulePending && (
                                                    <>
                                                        <Button type="button" variant="outline" size="sm" disabled title="Reschedule approval is not supported by the current API.">
                                                            Approve reschedule
                                                        </Button>
                                                        <Button type="button" variant="outline" size="sm" disabled title="Reschedule rejection is not supported by the current API.">
                                                            Reject reschedule
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                            {(isApproved || isReschedulePending) && (
                                                <p className="text-xs leading-5 text-gray-500">
                                                    {isReschedulePending
                                                        ? 'Reschedule decisions are not available through the current API.'
                                                        : 'Cancellation requests and completion updates are not available through the current API.'}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        )
                    })
                )}
            </section>

            {pagination.last_page > 1 && (
                <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-600">
                        Page {pagination.current_page} of {pagination.last_page} · {pagination.total} appointments
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(pagination.current_page - 1)}
                            disabled={pagination.current_page === 1}
                        >
                            Previous
                        </Button>
                        {getPageNumbers().map(page => (
                            <Button
                                key={page}
                                type="button"
                                variant={pagination.current_page === page ? 'default' : 'outline'}
                                size="sm"
                                aria-current={pagination.current_page === page ? 'page' : undefined}
                                onClick={() => handlePageChange(page)}
                                className={pagination.current_page === page ? 'bg-indigo-600 text-white' : ''}
                            >
                                {page}
                            </Button>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(pagination.current_page + 1)}
                            disabled={!pagination.has_more_pages}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}

            <Dialog open={isApproveDialogOpen} onOpenChange={(open) => {
                if (!open) {
                    setIsApproveDialogOpen(false)
                    setSelectedAppointment(null)
                }
            }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Approve appointment?</DialogTitle>
                        <DialogDescription>
                            This will confirm the appointment and notify the patient.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedAppointment && (
                        <div className="rounded-lg bg-gray-50 p-4 text-sm">
                            <p className="font-semibold text-gray-900">{selectedAppointment.patient.patient_name}</p>
                            <p className="mt-2 text-gray-700">{formatDate(selectedAppointment.appointment_date)}</p>
                            <p className="text-gray-700">{formatTime(selectedAppointment.appointment_time)}</p>
                            <p className="mt-2 text-xs text-gray-500">Appointment #{selectedAppointment.appointment_no}</p>
                        </div>
                    )}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsApproveDialogOpen(false)} disabled={isProcessing}>
                            Keep pending
                        </Button>
                        <Button
                            type="button"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => selectedAppointment && handleApprove(selectedAppointment.id)}
                            disabled={isProcessing || !selectedAppointment}
                        >
                            {isProcessing ? 'Approving...' : 'Confirm approval'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isRejectDialogOpen} onOpenChange={(open) => !open && closeRejectDialog()}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reject appointment</DialogTitle>
                        <DialogDescription>
                            Provide a reason for rejecting {selectedAppointment?.patient.patient_name}'s appointment.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label htmlFor="rejectionReason">Reason for rejection</Label>
                        <Textarea
                            id="rejectionReason"
                            placeholder="Explain why this appointment cannot be accepted..."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows={4}
                        />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={closeRejectDialog} disabled={isProcessing}>
                            Go back
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => selectedAppointment && handleReject(selectedAppointment.id, rejectionReason)}
                            disabled={isProcessing || !rejectionReason.trim()}
                        >
                            {isProcessing ? 'Rejecting...' : 'Reject appointment'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
                <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Appointment details</DialogTitle>
                        <DialogDescription>
                            {selectedAppointment?.appointment_no} · Patient consultation
                        </DialogDescription>
                    </DialogHeader>
                    {selectedAppointment && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                                {getProfileImageUrl(selectedAppointment.patient.profile_img) ? (
                                    <img
                                        src={getProfileImageUrl(selectedAppointment.patient.profile_img) ?? undefined}
                                        alt=""
                                        className="h-12 w-12 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                        <User className="h-6 w-6" aria-hidden="true" />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="font-semibold text-gray-900">{selectedAppointment.patient.patient_name}</p>
                                    <p className="text-sm text-gray-600">
                                        {[selectedAppointment.patient.age && `${selectedAppointment.patient.age} years`, selectedAppointment.patient.gender]
                                            .filter(Boolean)
                                            .join(' · ') || 'Patient'}
                                    </p>
                                </div>
                                <div className="ml-auto">{getStatusBadge(selectedAppointment.status)}</div>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-lg border p-3">
                                    <p className="text-xs font-medium text-gray-500">Email</p>
                                    <p className="mt-1 break-all text-sm text-gray-800">{selectedAppointment.patient.email}</p>
                                </div>
                                <div className="rounded-lg border p-3">
                                    <p className="text-xs font-medium text-gray-500">Phone</p>
                                    <p className="mt-1 text-sm text-gray-800">{selectedAppointment.patient.phone_number || 'Not provided'}</p>
                                </div>
                            </div>
                            <div className="rounded-xl border p-4">
                                <h3 className="font-semibold text-gray-900">Schedule</h3>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-lg bg-gray-50 p-3">
                                        <p className="text-xs font-medium text-gray-500">Original appointment</p>
                                        <p className="mt-1 text-sm text-gray-800">{formatDate(selectedAppointment.appointment_date)}</p>
                                        <p className="text-sm text-gray-800">{formatTime(selectedAppointment.appointment_time)}</p>
                                    </div>
                                    {selectedAppointment.requested_appointment_date && (
                                        <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-3">
                                            <p className="text-xs font-medium text-violet-800">Requested schedule</p>
                                            <p className="mt-1 text-sm text-gray-800">{formatDate(selectedAppointment.requested_appointment_date)}</p>
                                            {selectedAppointment.requested_appointment_time && (
                                                <p className="text-sm text-gray-800">{formatTime(selectedAppointment.requested_appointment_time)}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-sm font-medium text-gray-700">Reason for visit</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{selectedAppointment.reason_for_visit || 'Not provided'}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-700">Additional notes</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{selectedAppointment.notes || 'No additional notes'}</p>
                                </div>
                                {selectedAppointment.cancellation_reason && (
                                    <div>
                                        <p className="text-sm font-medium text-gray-700">Cancellation reason</p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{selectedAppointment.cancellation_reason}</p>
                                    </div>
                                )}
                                {selectedAppointment.rejection_reason && (
                                    <div>
                                        <p className="text-sm font-medium text-gray-700">Rejection reason</p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{selectedAppointment.rejection_reason}</p>
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                {canMarkAsPaid(selectedAppointment.status) && (
                                    <Button
                                        type="button"
                                        className="bg-indigo-600 hover:bg-indigo-700"
                                        onClick={() => handleMarkAsPaid(selectedAppointment.id)}
                                        disabled={isProcessing}
                                    >
                                        <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                        Mark as paid
                                    </Button>
                                )}
                                <Button type="button" variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>
                                    Close
                                </Button>
                            </DialogFooter>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AppointmentsTab