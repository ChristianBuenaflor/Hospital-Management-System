// src/components/DoctorAppointments.tsx
import { useState, useEffect, useCallback } from 'react'
import { Calendar, Clock, Mail, Phone, Check, X, User, Search } from 'lucide-react'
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

interface Patient {
    id: number
    patient_name: string
    email: string
    phone_number?: string
    profile_img?: string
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

const AppointmentsTab = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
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
    const fetchAppointments = useCallback(async (search: string = '', status: string = '', page: number = 1) => {
        try {
            setIsLoading(true)
            const token = localStorage.getItem('token')

            // Build query parameters for GET request
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            if (status) params.append('status', status)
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
                    if (data.data.length === 0 && (search || status)) {
                        toast.info('No appointments found with current filters')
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
            fetchAppointments(searchTerm, statusFilter, 1)
        }, 500) // 500ms debounce

        return () => clearTimeout(timeoutId)
    }, [searchTerm, statusFilter, fetchAppointments])

    // Handle page changes
    const handlePageChange = (page: number) => {
        fetchAppointments(searchTerm, statusFilter, page)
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
        toast.info('Filters cleared')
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

    const handleApprove = async (appointmentId: number) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')

            const approvePromise = fetch(`${API_BASE_URL}/approveappointment/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            }).then(async (response) => {
                const data = await response.json()
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to approve appointment')
                }
                return data
            })

            toast.promise(approvePromise, {
                loading: 'Approving appointment...',
                success: () => {
                    fetchAppointments(searchTerm, statusFilter, pagination.current_page)
                    return 'Appointment approved successfully!'
                },
                error: (error: any) => error.message || 'Failed to approve appointment'
            })

        } catch (error) {
            console.error('Error approving appointment:', error)
            toast.error('Error approving appointment. Please try again.')
        } finally {
            setIsProcessing(false)
        }
    }

    const handleReject = async (appointmentId: number, reason: string) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')

            const rejectPromise = fetch(`${API_BASE_URL}/rejectappointment/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    rejection_reason: reason || 'No reason provided'
                }),
            }).then(async (response) => {
                const data = await response.json()
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to reject appointment')
                }
                return data
            })

            toast.promise(rejectPromise, {
                loading: 'Rejecting appointment...',
                success: () => {
                    fetchAppointments(searchTerm, statusFilter, pagination.current_page)
                    setIsRejectDialogOpen(false)
                    setRejectionReason('')
                    setSelectedAppointment(null)
                    return 'Appointment rejected successfully!'
                },
                error: (error: any) => error.message || 'Failed to reject appointment'
            })

        } catch (error) {
            console.error('Error rejecting appointment:', error)
            toast.error('Error rejecting appointment. Please try again.')
        } finally {
            setIsProcessing(false)
        }
    }

    const handleMarkAsPaid = async (appointmentId: number) => {
        try {
            setIsProcessing(true)
            const token = localStorage.getItem('token')

            const markAsPaidPromise = fetch(`${API_BASE_URL}/markaspaid/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            }).then(async (response) => {
                const data = await response.json()
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to mark appointment as paid')
                }
                return data
            })

            toast.promise(markAsPaidPromise, {
                loading: 'Marking appointment as paid...',
                success: () => {
                    fetchAppointments(searchTerm, statusFilter, pagination.current_page)
                    return 'Appointment marked as paid successfully!'
                },
                error: (error: any) => error.message || 'Failed to mark appointment as paid'
            })

        } catch (error) {
            console.error('Error marking appointment as paid:', error)
            toast.error('Error marking appointment as paid. Please try again.')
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
        const statusConfig: { [key: string]: { variant: "default" | "destructive" | "outline", className: string, label: string } } = {
            'Pending': {
                variant: 'outline',
                className: 'bg-yellow-50 text-yellow-700 border-yellow-200',
                label: 'Pending'
            },
            'Rejected': {
                variant: 'destructive',
                className: 'bg-red-50 text-red-600 border-red-200',
                label: 'Rejected'
            },
            'Completed': {
                variant: 'default',
                className: 'bg-green-50 text-green-600 border-green-200',
                label: 'Completed'
            },
            'Approved': {
                variant: 'default',
                className: 'bg-blue-50 text-blue-600 border-blue-200',
                label: 'Approved'
            },
            'Cancelled': {
                variant: 'destructive',
                className: 'bg-red-50 text-red-600 border-red-200',
                label: 'Cancelled'
            },
            'Paid': {
                variant: 'default',
                className: 'bg-purple-50 text-purple-600 border-purple-200',
                label: 'Paid'
            },
        }

        const config = statusConfig[status] || statusConfig.Pending

        return (
            <Badge variant={config.variant} className={config.className}>
                {config.label}
            </Badge>
        )
    }

    const canTakeAction = (status: string) => {
        return status === 'Pending'
    }

    const canMarkAsPaid = (status: string) => {
        return status === 'Approved'
    }

    // Generate page numbers for pagination
    const getPageNumbers = () => {
        const pages = []
        const totalPages = pagination.last_page
        const currentPage = pagination.current_page

        // Show up to 5 page numbers
        let startPage = Math.max(1, currentPage - 2)
        let endPage = Math.min(totalPages, startPage + 4)

        // Adjust if we're near the start
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4)
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i)
        }

        return pages
    }

    if (isLoading) {
        return (
            <div className="p-8">
                <h1 className="text-2xl mb-6 font-semibold">My Appointments</h1>
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading appointments...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="p-8">
            <h1 className="text-2xl mb-6 font-semibold">My Appointments</h1>

            {/* Search and Filter Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            type="text"
                            placeholder="Search by patient name, date, or status..."
                            value={searchTerm}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => handleStatusFilterChange(e.target.value)}
                            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Paid">Paid</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearFilters}
                            disabled={!searchTerm && !statusFilter}
                        >
                            Clear
                        </Button>
                    </div>
                </div>
                {(searchTerm || statusFilter) && (
                    <p className="text-sm text-gray-500 mt-2">
                        Showing results for:
                        {searchTerm && ` search "${searchTerm}"`}
                        {searchTerm && statusFilter && ' and'}
                        {statusFilter && ` status "${statusFilter}"`}
                    </p>
                )}
            </div>

            {/* Appointments List */}
            <div className="grid gap-4 mb-6">
                {appointments.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
                        <User className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-4 text-lg font-medium text-gray-900">No appointments found</h3>
                        <p className="mt-2 text-gray-500">
                            {searchTerm || statusFilter
                                ? 'Try adjusting your search filters.'
                                : "You don't have any appointments yet."}
                        </p>
                    </div>
                ) : (
                    appointments.map((appointment) => (
                        <div
                            key={appointment.id}
                            className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow"
                        >
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                {/* Patient Info */}
                                <div className="flex items-start gap-4">
                                    <div className="w-16 h-16 rounded-full overflow-hidden bg-indigo-100 border-2 border-white shadow-lg flex items-center justify-center">
                                        {appointment.patient.profile_img ? (
                                            <img
                                                src={appointment.patient.profile_img}
                                                alt={appointment.patient.patient_name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <User className="h-8 w-8 text-indigo-600" />
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-lg text-gray-900 font-medium">
                                                {appointment.patient.patient_name}
                                            </h3>
                                            {getStatusBadge(appointment.status)}
                                        </div>

                                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                                            <div className="flex items-center gap-2">
                                                <Calendar size={16} />
                                                <span>{formatDate(appointment.appointment_date)}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock size={16} />
                                                <span>{formatTime(appointment.appointment_time)}</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                                            <div className="flex items-center gap-2">
                                                <Mail size={16} />
                                                <span>{appointment.patient.email}</span>
                                            </div>
                                            {appointment.patient.phone_number && (
                                                <div className="flex items-center gap-2">
                                                    <Phone size={16} />
                                                    <span>{appointment.patient.phone_number}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Appointment Details */}
                                        <div className="space-y-1 text-sm text-gray-600">
                                            <p>
                                                <span className="font-medium">Appointment #:</span> {appointment.appointment_no}
                                            </p>
                                            <p>
                                                <span className="font-medium">Reason:</span> {appointment.reason_for_visit}
                                            </p>
                                            {appointment.notes && (
                                                <p>
                                                    <span className="font-medium">Notes:</span> {appointment.notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2">
                                    {canTakeAction(appointment.status) && (
                                        <>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="text-red-600 border-red-300 hover:bg-red-50"
                                                onClick={() => openRejectDialog(appointment)}
                                                disabled={isProcessing}
                                            >
                                                <X size={16} className="mr-1" />
                                                Reject
                                            </Button>
                                            <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700"
                                                onClick={() => handleApprove(appointment.id)}
                                                disabled={isProcessing}
                                            >
                                                <Check size={16} className="mr-1" />
                                                Approve
                                            </Button>
                                        </>
                                    )}
                                    {canMarkAsPaid(appointment.status) && (
                                        <Button
                                            size="sm"
                                            className="bg-green-600 hover:bg-green-700"
                                            onClick={() => handleMarkAsPaid(appointment.id)}
                                            disabled={isProcessing}
                                        >
                                            <Check size={16} className="mr-1" />
                                            Mark as Paid
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Pagination */}
            {pagination.last_page > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-lg border p-4">
                    <div className="text-sm text-gray-600">
                        Showing page {pagination.current_page} of {pagination.last_page} •{' '}
                        {pagination.total} total appointments
                    </div>
                    <div className="flex items-center gap-1">
                        {/* Previous Button */}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(pagination.current_page - 1)}
                            disabled={pagination.current_page === 1}
                        >
                            Previous
                        </Button>

                        {/* Page Numbers */}
                        {getPageNumbers().map(page => (
                            <Button
                                key={page}
                                variant={pagination.current_page === page ? "default" : "outline"}
                                size="sm"
                                onClick={() => handlePageChange(page)}
                                className={pagination.current_page === page ? "bg-indigo-600 text-white" : ""}
                            >
                                {page}
                            </Button>
                        ))}

                        {/* Next Button */}
                        <Button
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

            {/* Reject Appointment Dialog */}
            <Dialog open={isRejectDialogOpen} onOpenChange={closeRejectDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reject Appointment</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to reject the appointment with {selectedAppointment?.patient.patient_name}?
                            Please provide a reason for rejection.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="rejectionReason">Reason for Rejection</Label>
                            <Textarea
                                id="rejectionReason"
                                placeholder="Enter the reason for rejecting this appointment..."
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                rows={3}
                                className="mt-2"
                            />
                        </div>
                    </div>

                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={closeRejectDialog}
                            className="flex-1"
                            disabled={isProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => selectedAppointment && handleReject(selectedAppointment.id, rejectionReason)}
                            className="flex-1"
                            disabled={isProcessing || !rejectionReason.trim()}
                        >
                            {isProcessing ? 'Rejecting...' : 'Reject Appointment'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AppointmentsTab