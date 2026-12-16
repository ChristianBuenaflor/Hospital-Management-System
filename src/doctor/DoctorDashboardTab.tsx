import { useState, useEffect } from 'react';
import { DollarSign, Calendar, Users, X, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';

interface DashboardSummary {
    earnings: number;
    appointments: number;
    patients: number;
}

interface LatestBooking {
    patient_name: string;
    status: string;
}

interface DashboardData {
    summary: DashboardSummary;
    latestBookings: LatestBooking[];
}

interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data: DashboardData;
}

export function DoctorDashboardTab() {
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/doctordashboard`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            });

            const data: ApiResponse = await response.json();

            if (data.isSuccess && data.data) {
                setDashboardData(data.data);
            } else {
                toast.error('Failed to fetch dashboard data');
                console.error('API Error:', data.message);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            toast.error('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const handleApprove = async (patientName: string) => {
        try {
            setIsProcessing(true);
            // Note: You'll need to implement the approve appointment endpoint
            // This is a placeholder - you'll need the appointment ID
            toast.success(`Appointment with ${patientName} approved`);
            // Refresh data after action
            fetchDashboardData();
        } catch (error) {
            console.error('Error approving appointment:', error);
            toast.error('Failed to approve appointment');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async (patientName: string) => {
        try {
            setIsProcessing(true);
            // Note: You'll need to implement the reject appointment endpoint
            // This is a placeholder - you'll need the appointment ID
            toast.success(`Appointment with ${patientName} rejected`);
            // Refresh data after action
            fetchDashboardData();
        } catch (error) {
            console.error('Error rejecting appointment:', error);
            toast.error('Failed to reject appointment');
        } finally {
            setIsProcessing(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusLower = status.toLowerCase();

        switch (statusLower) {
            case 'pending':
                return (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReject('Patient')} // Pass actual patient name
                            disabled={isProcessing}
                            className="p-1.5 hover:bg-red-50 text-red-500"
                        >
                            <X size={16} />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApprove('Patient')} // Pass actual patient name
                            disabled={isProcessing}
                            className="p-1.5 hover:bg-green-50 text-green-500"
                        >
                            <Check size={16} />
                        </Button>
                    </div>
                );
            case 'cancelled':
            case 'rejected':
                return <Badge variant="destructive" className="bg-red-50 text-red-600 border-red-200">
                    {status === 'rejected' ? 'Rejected' : 'Cancelled'}
                </Badge>;
            case 'completed':
                return <Badge className="bg-green-50 text-green-600 border-green-200">Completed</Badge>;
            case 'confirmed':
            case 'approved':
                return <Badge className="bg-blue-50 text-blue-600 border-blue-200">
                    {status === 'approved' ? 'Approved' : 'Confirmed'}
                </Badge>;
            default:
                return <Badge className="bg-gray-50 text-gray-600 border-gray-200">{status}</Badge>;
        }
    };

    if (loading) {
        return (
            <div className="p-8">
                {/* Stats Cards Loading */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {[...Array(3)].map((_, index) => (
                        <div key={index} className="bg-white rounded-lg border p-6 animate-pulse">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                                <div>
                                    <div className="h-6 bg-gray-200 rounded w-16 mb-2"></div>
                                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Latest Bookings Loading */}
                <div className="bg-white rounded-lg border animate-pulse">
                    <div className="p-6 border-b">
                        <div className="h-6 bg-gray-200 rounded w-32"></div>
                    </div>
                    <div className="divide-y">
                        {[...Array(5)].map((_, index) => (
                            <div key={index} className="p-6 flex items-center justify-between">
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                                <div className="h-6 bg-gray-200 rounded w-16"></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!dashboardData) {
        return (
            <div className="p-8">
                <h1 className="text-2xl mb-6 font-semibold">Doctor Dashboard</h1>
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">Failed to load dashboard data.</p>
                    <Button
                        onClick={fetchDashboardData}
                        className="mt-4 bg-indigo-600 hover:bg-indigo-700"
                    >
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    const { summary, latestBookings } = dashboardData;

    return (
        <div className="p-8">
            <h1 className="text-2xl mb-6 font-semibold">Doctor Dashboard</h1>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Earnings */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                            <DollarSign className="text-blue-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">${summary.earnings}</p>
                            <p className="text-sm text-gray-500">Total Earnings</p>
                        </div>
                    </div>
                </div>

                {/* Appointments */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
                            <Calendar className="text-purple-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">{summary.appointments}</p>
                            <p className="text-sm text-gray-500">Total Appointments</p>
                        </div>
                    </div>
                </div>

                {/* Patients */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center">
                            <Users className="text-indigo-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">{summary.patients}</p>
                            <p className="text-sm text-gray-500">Total Patients</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Latest Bookings */}
            <div className="bg-white rounded-lg border">
                <div className="p-6 border-b">
                    <div className="flex items-center gap-2">
                        <Calendar className="text-gray-600" size={20} />
                        <h2 className="text-lg font-medium text-gray-900">Latest Bookings</h2>
                    </div>
                </div>

                <div className="divide-y">
                    {latestBookings.length === 0 ? (
                        <div className="p-6 text-center text-gray-500">
                            No recent bookings
                        </div>
                    ) : (
                        latestBookings.map((booking, index) => (
                            <div
                                key={index}
                                className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex-1 min-w-0">
                                    <p className="text-gray-900 font-medium truncate">
                                        {booking.patient_name}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {getStatusBadge(booking.status)}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Refresh Button */}
            <div className="mt-6 flex justify-end">
                <Button
                    onClick={fetchDashboardData}
                    variant="outline"
                    className="bg-indigo-600 text-white hover:bg-indigo-700"
                >
                    Refresh Data
                </Button>
            </div>
        </div>
    );
}