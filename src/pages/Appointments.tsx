// src/pages/Appointments.tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from './components/Header'
import { Button } from '@/components/ui/button'
import { X, User, Search } from 'lucide-react'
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
    const [statusFilter, setStatusFilter] = useState('')
    const [isCanceling, setIsCanceling] = useState(false)

    // Fetch appointments from API
    const fetchAppointments = async (search: string = '', status: string = '') => {
        try {
            setIsLoading(true)
            const token = localStorage.getItem('token')

            // Build query parameters for GET request
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            if (status) params.append('status', status)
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
                    // Add mock data for demonstration
                    const appointmentsWithData = (data.data || []).map(appointment => ({
                        ...appointment,
                        consultation_fee: appointment.consultation_fee || 150,
                        payment_status: appointment.payment_status || 'pending',
                        doctor_address: "24 Main Street\n10 Clause Road\nCity, State 12345"
                    }))
                    setAppointments(appointmentsWithData)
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
        fetchAppointments(searchTerm, statusFilter)
        if (searchTerm || statusFilter) {
            toast.info('Searching appointments...')
        }
    }

    const handleStatusFilterChange = (status: string) => {
        setStatusFilter(status)
        fetchAppointments(searchTerm, status)
        if (status) {
            toast.info(`Filtering by ${status} appointments`)
        }
    }

    const formatDate = (dateString: string) => {
        if (!dateString) return 'Date not set'
        const date = new Date(dateString)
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


    const handleCancelAppointment = (appointment: Appointment) => {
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
                                await fetchAppointments(searchTerm, statusFilter)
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
        setStatusFilter('')
        fetchAppointments()
        toast.info('Filters cleared')
    }

    const getStatusBadge = (status: string) => {
        const statusConfig: { [key: string]: { color: string; label: string } } = {
            'Pending': { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
            'Scheduled': { color: 'bg-blue-100 text-blue-800', label: 'Scheduled' },
            'Confirmed': { color: 'bg-green-100 text-green-800', label: 'Confirmed' },
            'Cancelled': { color: 'bg-red-100 text-red-800', label: 'Cancelled' },
            'Completed': { color: 'bg-gray-100 text-gray-800', label: 'Completed' },
        }

        const config = statusConfig[status] || statusConfig.Pending

        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
        )
    }

    const canCancelAppointment = (status: string) => {
        return status === 'Pending' || status === 'Scheduled' || status === 'Confirmed'
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header />
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                        <p className="mt-4 text-gray-600">Loading appointments...</p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className=" mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header Section */}
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-semibold text-gray-700">My Appointments</h2>
                </div>

                {/* Search and Filter Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
                    <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Search by doctor name or appointment number..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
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
                                <option value="Scheduled">Scheduled</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Cancelled">Cancelled</option>
                                <option value="Completed">Completed</option>
                            </select>
                            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
                                Search
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleClearFilters}
                            >
                                Clear
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Appointments List */}
                <div className="space-y-6">
                    {appointments.length === 0 ? (
                        <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
                            <User className="mx-auto h-12 w-12 text-gray-400" />
                            <h3 className="mt-4 text-lg font-medium text-gray-900">No appointments found</h3>
                            <p className="mt-2 text-gray-500">
                                {searchTerm || statusFilter
                                    ? 'Try adjusting your search filters.'
                                    : "You don't have any appointments yet."}
                            </p>
                            {!searchTerm && !statusFilter && (
                                <Button
                                    onClick={() => navigate('/doctors-list')}
                                    className="mt-4 bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Book Your First Appointment
                                </Button>
                            )}
                        </div>
                    ) : (
                        appointments.map((appointment) => (
                            <div
                                key={appointment.appointment_id}
                                className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                            >
                                <div className="p-6 flex flex-col lg:flex-row gap-6">
                                    {/* Doctor Image */}
                                    <div className="flex-shrink-0">
                                        <div className="w-32 h-40 bg-indigo-100 rounded-lg overflow-hidden">
                                            <img
                                                src={appointment.doctor_profile_img}
                                                alt={appointment.doctor_name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>

                                    {/* Appointment Details */}
                                    <div className="flex-1 space-y-4">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h3 className="text-xl font-bold text-gray-900">
                                                    {appointment.doctor_name}
                                                </h3>
                                                <p className="text-gray-600 mt-1">{appointment.specialization}</p>
                                            </div>
                                            {getStatusBadge(appointment.status)}
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-600 mb-1">Address:</p>
                                            <p className="text-gray-700 whitespace-pre-line">
                                                {appointment.doctor_address || "24 Main Street\n10 Clause Road\nCity, State 12345"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-sm">
                                                <span className="text-gray-600">Date & Time:</span>{' '}
                                                <span className="text-gray-900">
                                                    {formatDate(appointment.appointment_date)} | {formatTime(appointment.appointment_time)}
                                                </span>
                                            </p>
                                        </div>

                                        {/* Additional Details */}
                                        {appointment.reason_for_visit && (
                                            <div>
                                                <p className="text-sm text-gray-600">
                                                    <span className="font-medium">Reason for Visit:</span> {appointment.reason_for_visit}
                                                </p>
                                            </div>
                                        )}

                                        {appointment.notes && (
                                            <div>
                                                <p className="text-sm text-gray-600">
                                                    <span className="font-medium">Notes:</span> {appointment.notes}
                                                </p>
                                            </div>
                                        )}

                                        <div className="text-xs text-gray-500">
                                            <span className="font-medium">Appointment #:</span> {appointment.appointment_no}
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-col gap-3 justify-center lg:min-w-[200px]">
                                        {appointment.status === 'Cancelled' ? (
                                            <div className="text-center">
                                                <span className="text-red-600 font-medium">Appointment Cancelled</span>
                                            </div>
                                        ) : (
                                            <>
                                                {appointment.payment_status === 'paid' ? (
                                                    <Button
                                                        disabled
                                                        className="bg-indigo-600 hover:bg-indigo-700"
                                                    >
                                                        Paid
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        onClick={() => handlePayment(appointment)}
                                                        className="bg-indigo-600 hover:bg-indigo-700"
                                                    >
                                                        Pay Online
                                                    </Button>
                                                )}

                                                {canCancelAppointment(appointment.status) && (
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => handleCancelAppointment(appointment)}
                                                        disabled={isCanceling}
                                                    >
                                                        <X className="h-4 w-4 mr-2" />
                                                        {isCanceling ? 'Cancelling...' : 'Cancel appointment'}
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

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
                        <DialogTitle>Cancel Appointment</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to cancel your appointment with {selectedAppointment?.doctor_name}?
                            This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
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