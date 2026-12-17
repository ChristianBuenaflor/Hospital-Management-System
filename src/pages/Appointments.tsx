// src/pages/Appointments.tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from './components/Header'
import { Button } from '@/components/ui/button'
import { CalendarDays, Clock3, Download, MapPin, Plus, Search, Star, X } from 'lucide-react'
import API_BASE_URL from '@/utils/api'
import { toast } from 'sonner'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

export interface Appointment {
    appointment_id: number;
    appointment_no: string;
    doctor_name: string;
    doctor_email: string;
    specialization: string;
    doctor_profile_img: string;
    appointment_date: string;
    appointment_time: string;
    reason_for_visit: string;
    notes: string;
    status: string;
    created_at: string;
    updated_at: string;
    doctor_id?: number | string;
    cancellation_reason?: string | null;
    rejection_reason?: string | null;
    requested_appointment_date?: string | null;
    requested_appointment_time?: string | null;
    consultation_fee?: number;
    payment_status?: string;
    doctor_address?: string;
}

interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data: Appointment[];
    pagination: {
        current_page: number;
        per_page: string;
        total: number;
        last_page: number;
        has_more_pages: boolean;
    };
}

const Appointments = () => {
    const navigate = useNavigate()
    const [appointments, setAppointments] = useState<Appointment[]>([])
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
    const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')
    const [dateFilter, setDateFilter] = useState('')
    const [isCanceling, setIsCanceling] = useState(false)

    // Fetch appointments from API
    const fetchAppointments = async (search: string = '') => {
        try {
            setIsLoading(true)
            const token = localStorage.getItem('token')

            // Build query parameters for GET request
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            params.append('per_page', '50')

            const response = await fetch(`${API_BASE_URL}/getmyappointments?${params.toString()}`, {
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
                    if (data.data.length === 0) {
                        toast.info('No appointments found')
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
    }

    useEffect(() => {
        fetchAppointments()
    }, [])

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        fetchAppointments(searchTerm)
    }

    const formatDate = (dateString: string) => {
        if (!dateString) return 'Date not set'
        const [year, month, day] = dateString.split(/[T ]/)[0].split('-').map(Number)
        const date = new Date(year, month - 1, day)
        return date.toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        })
    }

    const formatTime = (timeString: string) => {
        if (!timeString) return 'Time not set'

        // Handle both "HH:MM:SS" and "HH:MM" formats
        const [hours, minutes] = timeString.split(':')
        const hour = parseInt(hours)
        const ampm = hour >= 12 ? 'PM' : 'AM'
        const formattedHour = hour % 12 || 12
        return `${formattedHour}:${minutes.padStart(2, '0')} ${ampm}`
    }

    const hasThreeDaysNotice = (appointment: Appointment) => {
        // shortcut: Uses browser-local time; enforce the 72-hour cutoff in the API to prevent bypasses.
        const [year, month, day] = appointment.appointment_date.split(/[T ]/)[0].split('-').map(Number)
        const [hours, minutes, seconds = 0] = appointment.appointment_time.split(':').map(Number)
        const appointmentTime = new Date(year, month - 1, day, hours, minutes, seconds).getTime()
        return appointmentTime - Date.now() >= 72 * 60 * 60 * 1000
    }

    const isApprovedStatus = (status: string) => ['Approved', 'Scheduled', 'Confirmed'].includes(status)

    const handleCancelAppointment = (appointment: Appointment) => {
        if (isApprovedStatus(appointment.status) && !hasThreeDaysNotice(appointment)) {
            toast.error('Too late to change this appointment', {
                description: "Cancellation and rescheduling require at least 72 hours' notice.",
            })
            return
        }
        setSelectedAppointment(appointment)
        setIsCancelDialogOpen(true)
    }

    const handlePayment = (appointment: Appointment) => {
        // Navigate to payment page or open payment modal
        toast.info(`Initiating payment for appointment with ${appointment.doctor_name}`)
        console.log('Payment for appointment:', appointment)
        // You can implement payment logic here
    }

    const confirmCancelAppointment = async () => {
        if (selectedAppointment) {
            if (isApprovedStatus(selectedAppointment.status) && !hasThreeDaysNotice(selectedAppointment)) {
                setIsCancelDialogOpen(false)
                toast.error('Too late to change this appointment', {
                    description: "Cancellation and rescheduling require at least 72 hours' notice.",
                })
                return
            }

            try {
                setIsCanceling(true)
                const token = localStorage.getItem('token')

                const cancelPromise = fetch(`${API_BASE_URL}/cancelappointment/${selectedAppointment.appointment_id}`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                })

                toast.promise(cancelPromise, {
                    loading: 'Cancelling appointment...',
                    success: async (response: any) => {
                        if (response.ok) {
                            const data = await response.json()
                            if (data.isSuccess) {
                                // Refresh the appointments list
                                await fetchAppointments(searchTerm)
                                setIsCancelDialogOpen(false)
                                setSelectedAppointment(null)
                                return data.message || 'Appointment cancelled successfully'
                            } else {
                                throw new Error(data.message || 'Failed to cancel appointment')
                            }
                        } else {
                            throw new Error('Failed to cancel appointment')
                        }
                    },
                    error: (error: any) => {
                        return error.message || 'Failed to cancel appointment'
                    },
                })

            } catch (error) {
                console.error('Error cancelling appointment:', error)
                toast.error('Error cancelling appointment. Please try again.')
            } finally {
                setIsCanceling(false)
            }
        }
    }

    const handleClearFilters = () => {
        setSearchTerm('')
        setStatusFilter('All')
        setDateFilter('')
        fetchAppointments()
        toast.info('Filters cleared')
    }

    const getStatusBadge = (status: string) => {
        const statusConfig: { [key: string]: { color: string; label: string } } = {
            'Pending': { color: 'bg-amber-50 text-amber-800 ring-amber-200', label: 'Pending Approval' },
            'Approved': { color: 'bg-emerald-50 text-emerald-800 ring-emerald-200', label: 'Approved' },
            'Reschedule Pending': { color: 'bg-amber-50 text-amber-800 ring-amber-200', label: 'Reschedule Pending' },
            'Scheduled': { color: 'bg-sky-50 text-sky-800 ring-sky-200', label: 'Scheduled' },
            'Confirmed': { color: 'bg-emerald-50 text-emerald-800 ring-emerald-200', label: 'Confirmed' },
            'Cancelled': { color: 'bg-rose-50 text-rose-800 ring-rose-200', label: 'Cancelled' },
            'Rejected': { color: 'bg-rose-50 text-rose-800 ring-rose-200', label: 'Rejected' },
            'Completed': { color: 'bg-slate-100 text-slate-700 ring-slate-200', label: 'Completed' },
        }

        const config = statusConfig[status] || { color: 'bg-slate-100 text-slate-700 ring-slate-200', label: status }

        return (
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${config.color}`}>
                {config.label}
            </span>
        )
    }

    const canCancelAppointment = (status: string) => {
        return status === 'Pending' || isApprovedStatus(status)
    }

    const statusTabs = [
        { value: 'All', label: 'All Appointments' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Completed', label: 'Completed' },
        { value: 'Cancelled', label: 'Cancelled' },
    ]

    const dateFilteredAppointments = appointments.filter((appointment) =>
        !dateFilter || appointment.appointment_date.slice(0, 10) === dateFilter
    )

    const visibleAppointments = dateFilteredAppointments.filter((appointment) => {
        const matchesStatus = statusFilter === 'All'
            || (statusFilter === 'Pending'
                ? appointment.status === 'Pending' || appointment.status === 'Reschedule Pending'
                : statusFilter === 'Approved'
                    ? isApprovedStatus(appointment.status)
                    : appointment.status === statusFilter)
        return matchesStatus
    })

    const getStatusCount = (status: string) => {
        if (status === 'All') return dateFilteredAppointments.length
        if (status === 'Pending') {
            return dateFilteredAppointments.filter(appointment =>
                appointment.status === 'Pending' || appointment.status === 'Reschedule Pending'
            ).length
        }
        return dateFilteredAppointments.filter(appointment =>
            status === 'Approved' ? isApprovedStatus(appointment.status) : appointment.status === status
        ).length
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Header />
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                        <p className="mt-4 text-slate-600">Loading your appointments...</p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Header />

            <main className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 md:pb-10 lg:py-10">
                <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My appointments</h1>
                            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
                                {visibleAppointments.length} {visibleAppointments.length === 1 ? 'appointment' : 'appointments'}
                            </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">Review your visits and manage appointment requests.</p>
                    </div>
                    <Button
                        onClick={() => navigate('/doctors-list')}
                        className="min-h-11 gap-2 self-start bg-indigo-600 hover:bg-indigo-700 sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        Find a doctor
                    </Button>
                </section>

                <section aria-label="Search and filter appointments" className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                    <form onSubmit={handleSearch} className="flex flex-col gap-3 lg:flex-row">
                        <div className="relative min-w-0 flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                            <Input
                                type="text"
                                placeholder="Search by doctor name or appointment number"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-11 border-slate-200 pl-10 focus-visible:ring-indigo-500"
                                aria-label="Search by doctor or appointment number"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(190px,1fr)_auto_auto] lg:flex">
                            <label className="relative col-span-2 sm:col-span-1">
                                <span className="sr-only">Filter by appointment date</span>
                                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <Input
                                    id="appointment-date-filter"
                                    type="date"
                                    value={dateFilter}
                                    onChange={(e) => setDateFilter(e.target.value)}
                                    aria-label="Filter by appointment date"
                                    className="h-11 border-slate-200 pl-10 focus-visible:ring-indigo-500"
                                />
                            </label>
                            <Button type="submit" className="min-h-11 bg-indigo-600 px-5 hover:bg-indigo-700">
                                Search
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleClearFilters}
                                className="min-h-11 border-slate-200"
                            >
                                Clear filters
                            </Button>
                        </div>
                    </form>
                </section>

                <nav aria-label="Appointment status filters" className="mt-5 flex gap-2 overflow-x-auto pb-1">
                    {statusTabs.map((tab) => {
                        const isActive = statusFilter === tab.value
                        return (
                            <button
                                key={tab.value}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => setStatusFilter(tab.value)}
                                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isActive
                                    ? 'border-indigo-700 bg-indigo-700 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                                    }`}
                            >
                                {tab.label}
                                <span className={`rounded-full px-2 py-0.5 text-xs ${isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                    {getStatusCount(tab.value)}
                                </span>
                            </button>
                        )
                    })}
                </nav>

                <section aria-labelledby="appointments-list-title" className="mt-7">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 id="appointments-list-title" className="text-base font-semibold text-slate-900">Your visits</h2>
                        <span className="text-sm text-slate-500">{visibleAppointments.length} shown</span>
                    </div>

                    <div className="space-y-4">
                        {visibleAppointments.length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                    <CalendarDays className="h-6 w-6" aria-hidden="true" />
                                </div>
                                <h3 className="mt-4 text-lg font-semibold text-slate-900">No appointments found</h3>
                                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                                    {searchTerm || statusFilter !== 'All' || dateFilter
                                        ? 'Try a different search or clear your filters.'
                                        : "You don't have any appointments yet. Find a doctor to book your first visit."}
                                </p>
                                {!searchTerm && statusFilter === 'All' && !dateFilter && (
                                    <Button
                                        onClick={() => navigate('/doctors-list')}
                                        className="mt-5 min-h-11 bg-indigo-600 hover:bg-indigo-700"
                                    >
                                        Find a doctor
                                    </Button>
                                )}
                            </div>
                        ) : (
                            visibleAppointments.map((appointment) => {
                                const isPending = appointment.status === 'Pending';
                                const isApproved = isApprovedStatus(appointment.status);
                                const isReschedulePending = appointment.status === 'Reschedule Pending';
                                const isCompleted = appointment.status === 'Completed';
                                const isCancelled = appointment.status === 'Cancelled';
                                const isRejected = appointment.status === 'Rejected';
                                const canChangeApproved = !isApproved || hasThreeDaysNotice(appointment);
                                const scheduleStyle = isPending || isReschedulePending
                                    ? 'border-amber-200 bg-amber-50'
                                    : isApproved
                                        ? 'border-emerald-200 bg-emerald-50'
                                        : isCancelled || isRejected
                                            ? 'border-rose-100 bg-rose-50/70'
                                            : isCompleted
                                                ? 'border-slate-200 bg-slate-50'
                                                : 'border-indigo-100 bg-indigo-50/60';

                                return (
                                    <article
                                        key={appointment.appointment_id}
                                        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-colors hover:border-indigo-200"
                                    >
                                        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_250px] lg:gap-6">
                                            <div className="min-w-0">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <img
                                                            src={appointment.doctor_profile_img}
                                                            alt=""
                                                            className="h-14 w-14 shrink-0 rounded-xl bg-indigo-50 object-cover"
                                                        />
                                                        <div className="min-w-0">
                                                            <h3 className="truncate text-lg font-semibold text-slate-900">
                                                                {appointment.doctor_name}
                                                            </h3>
                                                            <p className="mt-0.5 text-sm text-slate-600">{appointment.specialization}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex shrink-0 flex-col items-end gap-2">
                                                        {getStatusBadge(appointment.status)}
                                                        <span className="text-xs text-slate-500">#{appointment.appointment_no}</span>
                                                    </div>
                                                </div>

                                                {appointment.doctor_address && (
                                                    <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
                                                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                                        <span className="whitespace-pre-line">{appointment.doctor_address}</span>
                                                    </p>
                                                )}

                                                {(appointment.reason_for_visit || appointment.notes) && (
                                                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                                        {appointment.reason_for_visit && (
                                                            <div className="rounded-lg bg-slate-50 p-3">
                                                                <p className="text-xs font-medium text-slate-500">Reason for visit</p>
                                                                <p className="mt-1 text-sm leading-5 text-slate-800">{appointment.reason_for_visit}</p>
                                                            </div>
                                                        )}
                                                        {appointment.notes && (
                                                            <div className="rounded-lg bg-slate-50 p-3">
                                                                <p className="text-xs font-medium text-slate-500">Additional notes</p>
                                                                <p className="mt-1 text-sm leading-5 text-slate-800">{appointment.notes}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {((isCancelled && appointment.cancellation_reason) || (isRejected && appointment.rejection_reason)) && (
                                                    <div className="mt-3 rounded-lg border border-rose-100 bg-rose-50/70 p-3">
                                                        <p className="text-xs font-medium text-rose-800">
                                                            {isRejected ? 'Rejection reason' : 'Cancellation reason'}
                                                        </p>
                                                        <p className="mt-1 text-sm leading-5 text-rose-900">
                                                            {isRejected ? appointment.rejection_reason : appointment.cancellation_reason}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <aside className="flex flex-col gap-3">
                                                <div className={`rounded-lg border p-4 ${scheduleStyle}`}>
                                                    <div className="flex items-start gap-3">
                                                        <div className={`mt-0.5 rounded-md bg-white p-2 ${isPending || isReschedulePending ? 'text-amber-800' : isApproved ? 'text-emerald-700' : isCancelled || isRejected ? 'text-rose-700' : 'text-indigo-700'}`}>
                                                            <CalendarDays className="h-4 w-4" aria-hidden="true" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-medium text-slate-600">
                                                                {isPending
                                                                    ? 'Requested appointment'
                                                                    : isReschedulePending
                                                                        ? 'Current approved appointment'
                                                                        : 'Appointment schedule'}
                                                            </p>
                                                            <p className="mt-1 text-sm font-semibold text-slate-900">
                                                                {formatDate(appointment.appointment_date)}
                                                            </p>
                                                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700">
                                                                <Clock3 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                                                {formatTime(appointment.appointment_time)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {isReschedulePending && (
                                                        <div className="mt-3 border-t border-amber-200 pt-3">
                                                            <p className="text-xs font-medium text-amber-900">Requested new schedule</p>
                                                            {appointment.requested_appointment_date && appointment.requested_appointment_time ? (
                                                                <>
                                                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                                                        {formatDate(appointment.requested_appointment_date)}
                                                                    </p>
                                                                    <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700">
                                                                        <Clock3 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                                                        {formatTime(appointment.requested_appointment_time)}
                                                                    </p>
                                                                </>
                                                            ) : (
                                                                <p className="mt-1 text-xs leading-5 text-amber-800">
                                                                    Requested date and time are not available from the appointment service yet.
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                    {isPending && (
                                                        <p className="mt-3 border-t border-amber-200 pt-2 text-xs leading-5 text-amber-800">
                                                            Date and time are read-only while you wait for approval.
                                                        </p>
                                                    )}
                                                    {isReschedulePending && (
                                                        <p className="mt-3 border-t border-amber-200 pt-2 text-xs leading-5 text-amber-800">
                                                            Your current approved appointment remains active until the doctor approves the new schedule.
                                                        </p>
                                                    )}
                                                </div>

                                                {isPending && (
                                                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-900">
                                                        Awaiting the doctor&apos;s approval.
                                                    </p>
                                                )}

                                                {(isCancelled || isRejected) && (
                                                    <div className="flex flex-col gap-2">
                                                        <p className={`rounded-lg px-3 py-2 text-center text-sm font-medium ${isRejected ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'}`}>
                                                            {isRejected ? 'Appointment rejected' : 'Appointment cancelled'}
                                                        </p>
                                                        <Button
                                                            type="button"
                                                            onClick={() => navigate('/doctors-list')}
                                                            className="min-h-10 bg-indigo-600 hover:bg-indigo-700"
                                                        >
                                                            Book again
                                                        </Button>
                                                    </div>
                                                )}

                                                {isApproved && (
                                                    <>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            disabled
                                                            aria-describedby={`reschedule-note-${appointment.appointment_id}`}
                                                            className="min-h-10 border-slate-200"
                                                        >
                                                            Reschedule
                                                        </Button>
                                                        <p id={`reschedule-note-${appointment.appointment_id}`} className="text-xs leading-5 text-slate-500">
                                                            Rescheduling needs at least 72 hours&apos; notice and is unavailable until the appointment service supports requests.
                                                        </p>
                                                    </>
                                                )}

                                                {isCompleted && (
                                                    <div className="flex flex-col gap-2">
                                                        <Button type="button" variant="outline" disabled className="min-h-10 border-slate-200">
                                                            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                                                            Appointment slip
                                                        </Button>
                                                        <Button type="button" variant="outline" disabled className="min-h-10 border-slate-200">
                                                            <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                                                            Review doctor
                                                        </Button>
                                                        <p className="text-xs leading-5 text-slate-500">
                                                            Downloads and reviews are not supported by the appointment service yet.
                                                        </p>
                                                    </div>
                                                )}

                                                {appointment.payment_status && !isCancelled && !isRejected && !isCompleted && (
                                                    appointment.payment_status === 'paid' ? (
                                                        <Button disabled className="min-h-10 bg-emerald-50 text-emerald-800 hover:bg-emerald-50">
                                                            Paid
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            onClick={() => handlePayment(appointment)}
                                                            className="min-h-10 bg-indigo-600 hover:bg-indigo-700"
                                                        >
                                                            Pay online
                                                        </Button>
                                                    )
                                                )}

                                                {canCancelAppointment(appointment.status) && (
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => handleCancelAppointment(appointment)}
                                                        disabled={isCanceling || !canChangeApproved}
                                                        className="min-h-10 border-slate-200"
                                                    >
                                                        <X className="mr-2 h-4 w-4" aria-hidden="true" />
                                                        {isCanceling ? 'Cancelling...' : isPending ? 'Cancel request' : 'Cancel appointment'}
                                                    </Button>
                                                )}

                                                {isApproved && !canChangeApproved && (
                                                    <p className="text-xs leading-5 text-amber-800">
                                                        Cancellation is disabled within 72 hours of the appointment.
                                                    </p>
                                                )}
                                            </aside>
                                        </div>
                                    </article>
                                );
                            })
                        )}
                    </div>
                </section>

                {/* Bottom Navigation for Mobile */}
                <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 md:hidden">
                    <div className="flex justify-between items-center max-w-6xl mx-auto">
                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2"
                            onClick={() => navigate('/profile')}
                        >
                            <div className="w-6 h-6 rounded-full bg-gray-200" />
                            <span className="text-xs">My Profile</span>
                        </Button>

                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2 text-indigo-600"
                        >
                            <div className="w-6 h-6 rounded-full bg-indigo-100" />
                            <span className="text-xs">My Appointments</span>
                        </Button>

                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2"
                            onClick={() => {
                                localStorage.clear()
                                navigate('/')
                                window.location.reload()
                                toast.info('Logged out successfully')
                            }}
                        >
                            <div className="w-6 h-6 rounded-full bg-gray-200" />
                            <span className="text-xs">Logout</span>
                        </Button>
                    </div>
                </div>
            </main>

            {/* Cancel Appointment Dialog */}
            <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedAppointment?.status === 'Pending' ? 'Cancel appointment request?' : 'Cancel appointment?'}
                        </DialogTitle>
                        <DialogDescription>
                            This will cancel your appointment with {selectedAppointment?.doctor_name} and cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <label htmlFor="cancellation-reason" className="text-sm font-medium text-slate-700">
                            Cancellation reason
                        </label>
                        <textarea
                            id="cancellation-reason"
                            disabled
                            rows={3}
                            placeholder="Reason capture is not available yet."
                            aria-describedby="cancellation-reason-note"
                            className="w-full resize-none rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 placeholder:text-slate-400 disabled:cursor-not-allowed"
                        />
                        <p id="cancellation-reason-note" className="text-xs leading-5 text-slate-500">
                            The current appointment service does not accept a cancellation reason.
                        </p>
                    </div>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={() => setIsCancelDialogOpen(false)}
                            className="flex-1"
                            disabled={isCanceling}
                        >
                            Keep Appointment
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={confirmCancelAppointment}
                            className="flex-1"
                            disabled={isCanceling}
                        >
                            {isCanceling ? 'Cancelling...' : 'Cancel Appointment'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default Appointments