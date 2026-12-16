import { useState } from 'react';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminDashboardTab } from './AdminDashboardTab';
import { AdminAppointmentsTab } from './AdminAppointments';
import { PatientsListTab } from './PatientListTab';
import { AddDoctorTab } from './AddDoctorTab';
import AdminMedicalRecords from './AdminMedicalRecords';
import { DoctorsListTab } from './DoctorsListTab';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';
import { useNavigate } from 'react-router-dom';


export function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const navigate = useNavigate();

    const handleLogout = async () => {
        setIsLoggingOut(true);

        try {
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                }
            });

            const data = await response.json();

            if (data.isSuccess) {
                // Clear all authentication data
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                localStorage.removeItem('userRole');

                toast.success('Logged out successfully!');
                navigate("/");
            } else {
                toast.error('Logout failed: ' + (data.message || 'Unknown error'));
            }

        } catch (error) {
            console.error('Logout error:', error);
            toast.error('Network error during logout');
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Sidebar */}
            <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />

            {/* Main Content */}
            <div className="flex-1 flex flex-col">
                {/* Top Bar */}
                <header className="bg-white border-b px-8 py-4">
                    <div className="flex items-center justify-end">
                        <Button
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            className="gap-2 bg-indigo-600 hover:bg-indigo-700 rounded-full"
                        >
                            {isLoggingOut ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Logging out...
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                    </svg>
                                    Logout
                                </>
                            )}
                        </Button>
                    </div>
                </header>

                {/* Content Area */}
                <main className="flex-1">
                    {activeTab === 'dashboard' && <AdminDashboardTab />}
                    {activeTab === 'medical-records' && <AdminMedicalRecords />}
                    {activeTab === 'appointments' && <AdminAppointmentsTab />}
                    {activeTab === 'add-doctor' && <AddDoctorTab />}
                    {activeTab === 'doctors-list' && <DoctorsListTab />}
                    {activeTab === 'patient-list' && <PatientsListTab />}
                </main>
            </div>
        </div>
    );
}