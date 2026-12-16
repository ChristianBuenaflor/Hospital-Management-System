import { useState, useEffect, useCallback } from 'react';
import { Calendar, Clock, Stethoscope, Check, X, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';
import type { Appointment, PaginationInfo, AppointmentsResponse } from '@/types/types';

export function AdminAppointmentsTab() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [pagination, setPagination] = useState<PaginationInfo>({
        current_page: 1,
        per_page: "10",
        total: 0,
        last_page: 1,
        has_more_pages: false,
    });
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    // Debounced fetch function
    const fetchAppointments = useCallback(async (search = '', status = '', page = 1) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const params = new URLSearchParams({
                search,
                page: page.toString(),
                per_page: '10',
            });

            // Add status filter if provided
            if (status) {
                params.append('status', status);
            }

            const response = await fetch(`${API_BASE_URL}/getappointments?${params}`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const data: AppointmentsResponse = await response.json();

            if (data.isSuccess && data.data) {
                setAppointments(data.data);
                setPagination(data.pagination);
                if (data.data.length === 0 && (search || status)) {
                    toast.info('No appointments found with current filters');
                }
            } else {
                toast.error('Failed to fetch appointments');
                setAppointments([]);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
            toast.error('Failed to load appointments');
            setAppointments([]);
        } finally {
            setLoading(false);
        }
    }, []);

    // Real-time search with debouncing
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchAppointments(searchTerm, statusFilter, 1);
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [searchTerm, statusFilter, fetchAppointments]);

    const handleSearchChange = (value: string) => {
        setSearchTerm(value);
        // Reset to first page when searching
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleStatusFilterChange = (value: string) => {
        setStatusFilter(value);
        // Reset to first page when filtering
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        toast.info('Filters cleared');
    };

    const handleApprove = async (appointmentId: string) => {
        try {
            setIsProcessing(true);
            const token = localStorage.getItem('token');

            const approvePromise = fetch(`${API_BASE_URL}/approveappointment/${appointmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            }).then(async (response) => {
                const data = await response.json();
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to approve appointment');
                }
                return data;
            });

            toast.promise(approvePromise, {
                loading: 'Approving appointment...',
                success: () => {
                    fetchAppointments(searchTerm, statusFilter, pagination.current_page);
                    return 'Appointment approved successfully!';
                },
                error: (error: any) => error.message || 'Failed to approve appointment'
            });

        } catch (error) {
            console.error('Error approving appointment:', error);
            toast.error('Error approving appointment. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async (appointmentId: string, reason: string) => {
        try {
            setIsProcessing(true);
            const token = localStorage.getItem('token');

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
                const data = await response.json();
                if (!response.ok || !data.isSuccess) {
                    throw new Error(data.message || 'Failed to reject appointment');
                }
                return data;
            });

            toast.promise(rejectPromise, {
                loading: 'Rejecting appointment...',
                success: () => {
                    fetchAppointments(searchTerm, statusFilter, pagination.current_page);
                    setIsRejectDialogOpen(false);
                    setRejectionReason('');
                    setSelectedAppointment(null);
                    return 'Appointment rejected successfully!';
                },
                error: (error: any) => error.message || 'Failed to reject appointment'
            });

        } catch (error) {
            console.error('Error rejecting appointment:', error);
            toast.error('Error rejecting appointment. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const openRejectDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment);
        setIsRejectDialogOpen(true);
    };

    const closeRejectDialog = () => {
        setIsRejectDialogOpen(false);
        setRejectionReason('');
        setSelectedAppointment(null);
    };

    const handlePageChange = (newPage: number) => {
        fetchAppointments(searchTerm, statusFilter, newPage);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (timeString: string) => {
        const [hours, minutes] = timeString.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    };

    const getStatusBadge = (status: string) => {
        const statusLower = status.toLowerCase();
        switch (statusLower) {
            case 'pending':
                return <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
            case 'cancelled':
                return <Badge variant="destructive" className="bg-red-50 text-red-600 border-red-200">Cancelled</Badge>;
            case 'rejected':
                return <Badge variant="destructive" className="bg-red-50 text-red-600 border-red-200">Rejected</Badge>;
            case 'completed':
                return <Badge className="bg-green-50 text-green-600 border-green-200">Completed</Badge>;
            case 'confirmed':
                return <Badge className="bg-blue-50 text-blue-600 border-blue-200">Confirmed</Badge>;
            case 'approved':
                return <Badge className="bg-blue-50 text-blue-600 border-blue-200">Approved</Badge>;
            default:
                return <Badge className="bg-gray-50 text-gray-600 border-gray-200">{status}</Badge>;
        }
    };

    const getStatusActions = (appointment: Appointment) => {
        const status = appointment.status.toLowerCase();

        switch (status) {
            case 'pending':
                return (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openRejectDialog(appointment)}
                            disabled={isProcessing}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                            <X size={16} />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApprove(appointment.id)}
                            disabled={isProcessing}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        >
                            <Check size={16} />
                        </Button>
                    </div>
                );
            case 'confirmed':
            case 'approved':
                return (
                    
                    // <div className="flex items-center gap-2">
                    //     <Button
                    //         variant="ghost"
                    //         size="sm"
                    //         onClick={() => openRejectDialog(appointment)}
                    //         disabled={isProcessing}
                    //         className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    //     >
                    //         <X size={16} />
                    //     </Button>
                    // </div>
                    
                    <span className="text-sm text-gray-500">No actions available</span>
                );
            case 'completed':
            case 'cancelled':
            case 'rejected':
                return (
                    <span className="text-sm text-gray-500">No actions available</span>
                );
            default:
                return null;
        }
    };

    if (loading) {
        return (
            <div className="p-8 flex justify-center items-center min-h-64">
                <div className="text-lg">Loading appointments...</div>
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold">All Appointments</h1>
                <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Search appointments..."
                                value={searchTerm}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                className="w-64 pl-10"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => handleStatusFilterChange(e.target.value)}
                            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleClearFilters}
                            disabled={!searchTerm && !statusFilter}
                        >
                            Clear
                        </Button>
                    </div>
                </div>
            </div>

            {/* Active Filters Display */}
            {(searchTerm || statusFilter) && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 text-sm text-blue-800">
                        <span className="font-medium">Active filters:</span>
                        {searchTerm && (
                            <Badge variant="outline" className="bg-white">
                                Search: "{searchTerm}"
                            </Badge>
                        )}
                        {statusFilter && (
                            <Badge variant="outline" className="bg-white">
                                Status: {statusFilter}
                            </Badge>
                        )}
                        <span className="text-blue-600 ml-2">
                            • Results update automatically as you type
                        </span>
                    </div>
                </div>
            )}

            {appointments.length === 0 ? (
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">No appointments found.</p>
                    {(searchTerm || statusFilter) && (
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
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Date & Time</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Contact</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Reason</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Status</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {appointments.map((appointment) => {
                                        const patientImageUrl = appointment.patient.profile_img;
                                        const doctorImageUrl = appointment.doctor.profile_img;

                                        return (
                                            <tr key={appointment.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {patientImageUrl ? (
                                                            <img
                                                                src={patientImageUrl}
                                                                alt={appointment.patient.full_name}
                                                                className="w-10 h-10 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                                <span className="text-sm font-medium text-gray-600">
                                                                    {appointment.patient.full_name.split(' ').map(n => n[0]).join('')}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="font-medium text-gray-900 block">
                                                                {appointment.patient.full_name}
                                                            </span>
                                                            <span className="text-sm text-gray-500">
                                                                {appointment.patient.age} yrs • {appointment.patient.gender}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2 text-gray-700">
                                                        {doctorImageUrl ? (
                                                            <img
                                                                src={doctorImageUrl}
                                                                alt={appointment.doctor.doctor_name}
                                                                className="w-6 h-6 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <Stethoscope size={16} className="text-indigo-600" />
                                                        )}
                                                        <div>
                                                            <span className="block">{appointment.doctor.doctor_name}</span>
                                                            <span className="text-sm text-gray-500">
                                                                {appointment.doctor.qualifications}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="space-y-1 text-sm">
                                                        <div className="flex items-center gap-2 text-gray-700">
                                                            <Calendar size={14} />
                                                            <span>{formatDate(appointment.appointment_date)}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-gray-600">
                                                            <Clock size={14} />
                                                            <span>{formatTime(appointment.appointment_time)}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700">
                                                        <div>{appointment.patient.email}</div>
                                                        <div className="text-gray-500">{appointment.patient.phone_number}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700 max-w-xs">
                                                        {appointment.reason_for_visit}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {getStatusBadge(appointment.status)}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {getStatusActions(appointment)}
                                                </td>
                                            </tr>
                                        );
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

            {/* Reject Appointment Dialog */}
            <Dialog open={isRejectDialogOpen} onOpenChange={closeRejectDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reject Appointment</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to reject the appointment with {selectedAppointment?.patient.full_name}?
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
    );
}