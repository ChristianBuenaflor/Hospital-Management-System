import { useState, useEffect } from 'react';
import { DollarSign, Users, Calendar, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';

interface DashboardSummary {
    doctors: number;
    patients: number;
    appointments: number;
    earnings: number;
}

interface LatestAppointment {
    id: number;
    patient_name: string;
    doctor_name: string;
    appointment_date: string;
    status: string;
}

interface TopDoctor {
    doctor_name: string;
    specialization: string;
    appointments_completed: number;
}

interface DashboardData {
    summary: DashboardSummary;
    latestAppointments: LatestAppointment[];
    topDoctors: TopDoctor[];
}

interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data: DashboardData;
}

export function AdminDashboardTab() {
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/admindashboard`, {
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

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const getStatusBadge = (status: string) => {
        const statusLower = status.toLowerCase();
        switch (statusLower) {
            case 'pending':
                return 'bg-yellow-50 text-yellow-600';
            case 'completed':
                return 'bg-green-50 text-green-600';
            case 'confirmed':
            case 'approved':
                return 'bg-blue-50 text-blue-600';
            case 'cancelled':
            case 'rejected':
                return 'bg-red-50 text-red-600';
            default:
                return 'bg-gray-50 text-gray-600';
        }
    };

    if (loading) {
        return (
            <div className="p-8">
                <h1 className="text-2xl mb-6 font-semibold">Dashboard Overview</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {[...Array(4)].map((_, index) => (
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
                <div className="grid lg:grid-cols-2 gap-6">
                    {[...Array(2)].map((_, index) => (
                        <div key={index} className="bg-white rounded-lg border animate-pulse">
                            <div className="p-6 border-b">
                                <div className="h-6 bg-gray-200 rounded w-32"></div>
                            </div>
                            <div className="divide-y">
                                {[...Array(5)].map((_, itemIndex) => (
                                    <div key={itemIndex} className="p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                                            <div>
                                                <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                                                <div className="h-3 bg-gray-200 rounded w-16"></div>
                                            </div>
                                        </div>
                                        <div className="h-6 bg-gray-200 rounded w-16"></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (!dashboardData) {
        return (
            <div className="p-8">
                <h1 className="text-2xl mb-6 font-semibold">Dashboard Overview</h1>
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">Failed to load dashboard data.</p>
                    <button
                        onClick={fetchDashboardData}
                        className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const { summary, latestAppointments, topDoctors } = dashboardData;

    return (
        <div className="p-8">
            <h1 className="text-2xl mb-6 font-semibold">Dashboard Overview</h1>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Doctors */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                            <Stethoscope className="text-blue-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">{summary.doctors}</p>
                            <p className="text-sm text-gray-500">Doctors</p>
                        </div>
                    </div>
                </div>

                {/* Total Appointments */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
                            <Calendar className="text-purple-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">{summary.appointments}</p>
                            <p className="text-sm text-gray-500">Appointments</p>
                        </div>
                    </div>
                </div>

                {/* Total Patients */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center">
                            <Users className="text-indigo-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">{summary.patients}</p>
                            <p className="text-sm text-gray-500">Patients</p>
                        </div>
                    </div>
                </div>

                {/* Total Earnings */}
                <div className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                            <DollarSign className="text-green-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-gray-900">${summary.earnings}</p>
                            <p className="text-sm text-gray-500">Total Earnings</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Latest Appointments */}
                <div className="bg-white rounded-lg border">
                    <div className="p-6 border-b">
                        <h3 className="text-lg font-medium text-gray-900">Latest Appointments</h3>
                    </div>
                    <div className="divide-y">
                        {latestAppointments.length === 0 ? (
                            <div className="p-6 text-center text-gray-500">
                                No recent appointments
                            </div>
                        ) : (
                            latestAppointments.map((appointment) => (
                                <div key={appointment.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3 mb-1">
                                            <p className="text-sm font-medium text-gray-900 truncate">
                                                {appointment.patient_name}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <span>With: {appointment.doctor_name}</span>
                                            <span>•</span>
                                            <span>{formatDate(appointment.appointment_date)}</span>
                                        </div>
                                    </div>
                                    <span
                                        className={`text-xs px-2 py-1 rounded capitalize ${getStatusBadge(appointment.status)}`}
                                    >
                                        {appointment.status.toLowerCase()}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Top Doctors */}
                <div className="bg-white rounded-lg border">
                    <div className="p-6 border-b">
                        <h3 className="text-lg font-medium text-gray-900">Top Doctors</h3>
                        <p className="text-sm text-gray-500 mt-1">By completed appointments</p>
                    </div>
                    <div className="divide-y">
                        {topDoctors.length === 0 ? (
                            <div className="p-6 text-center text-gray-500">
                                No doctor data available
                            </div>
                        ) : (
                            topDoctors.map((doctor, index) => (
                                <div key={index} className="p-4 flex items-center justify-between hover:bg-gray-50">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">
                                            {doctor.doctor_name}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                            {doctor.specialization}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded">
                                            {doctor.appointments_completed} completed
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Refresh Button */}
            <div className="mt-6 flex justify-end">
                <button
                    onClick={fetchDashboardData}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm"
                >
                    Refresh Data
                </button>
            </div>
        </div>
    );
}