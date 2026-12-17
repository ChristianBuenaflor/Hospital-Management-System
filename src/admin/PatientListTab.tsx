import { useState, useEffect } from 'react';
import { Trash2, Edit, Search, Mail, Phone, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EditPatientModal } from './components/EditPatientModal';
import { AdminTableActionMenu } from './components/AdminTableActionMenu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';
import type { Patient, PaginationInfo, PatientsResponse } from '@/types/types';



export function PatientsListTab() {
    const [patientsList, setPatientsList] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [pagination, setPagination] = useState<PaginationInfo>({
        current_page: 1,
        per_page: "10",
        total: 0,
        last_page: 1,
        has_more_pages: false,
    });

    // Edit modal states
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

    const fetchPatients = async (search = '', page = 1) => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                search,
                page: page.toString(),
                per_page: '10',
            });

            const response = await fetch(`${API_BASE_URL}/getpatients?${params}`);
            const data: PatientsResponse = await response.json();

            console.log("PATIENTS DATA:", data);

            if (data.isSuccess && data.data) {
                setPatientsList(data.data);
                setPagination(data.pagination);
            } else {
                toast.error('Failed to fetch patients');
                setPatientsList([]);
            }
        } catch (error) {
            console.error('Error fetching patients:', error);
            toast.error('Failed to load patients');
            setPatientsList([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchPatients(searchTerm, 1);
    };

    const handleEdit = (patient: Patient) => {
        setSelectedPatient(patient);
        setEditModalOpen(true);
    };

    const handlePatientUpdated = () => {
        fetchPatients(searchTerm, pagination.current_page);
    };

    const handleDeleteClick = (patientId: string) => {
        setSelectedPatientId(patientId);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (selectedPatientId) {
            try {
                const response = await fetch(`${API_BASE_URL}/deletepatient/${selectedPatientId}`, {
                    method: 'POST',
                });

                const result = await response.json();

                if (result.isSuccess) {
                    setPatientsList(patientsList.filter(p => p.id !== selectedPatientId));
                    toast.success('Patient archived successfully');
                } else {
                    toast.error(result.message || 'Failed to archive patient');
                }
            } catch (error) {
                console.error('Error archiving patient:', error);
                toast.error('Failed to archive patient');
            } finally {
                setDeleteDialogOpen(false);
                setSelectedPatientId(null);
            }
        }
    };

    const handlePageChange = (newPage: number) => {
        fetchPatients(searchTerm, newPage);
    };

    const formatAddress = (address: string | undefined): string => {
        if (!address) return 'N/A';
        return address.length > 30 ? `${address.substring(0, 30)}...` : address;
    };

    if (loading) {
        return (
            <div className="p-8 flex justify-center items-center min-h-64">
                <div className="text-lg">Loading patients...</div>
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold">All Patients</h1>
                <div className="flex items-center gap-4">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <Input
                            type="text"
                            placeholder="Search patients..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-64"
                        />
                        <Button type="submit" variant="outline" size="sm">
                            <Search size={16} />
                        </Button>
                    </form>
                </div>
            </div>

            {patientsList.length === 0 ? (
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">No patients found.</p>
                </div>
            ) : (
                <>
                    <div className="bg-white rounded-lg border overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Patient</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Contact</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Address</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Age/Gender</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {patientsList.map((patient) => {
                                        const profileImageUrl = patient.profile_img;
                                        return (
                                            <tr key={patient.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {profileImageUrl ? (
                                                            <img
                                                                src={profileImageUrl}
                                                                alt={patient.full_name}
                                                                className="w-10 h-10 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                                <span className="text-sm font-medium text-gray-600">
                                                                    {patient.full_name.split(' ').map(n => n[0]).join('')}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="font-medium text-gray-900 block">
                                                                {patient.full_name}
                                                            </span>
                                                            <span className="text-sm text-gray-500">
                                                                {patient.email}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="space-y-1 text-sm">
                                                        <div className="flex items-center gap-2 text-gray-700">
                                                            <Mail size={14} className="text-gray-400" />
                                                            <span>{patient.email}</span>
                                                        </div>
                                                        {patient.phone_number && (
                                                            <div className="flex items-center gap-2 text-gray-600">
                                                                <Phone size={14} className="text-gray-400" />
                                                                <span>{patient.phone_number}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    <div className="flex items-start gap-2 max-w-xs">
                                                        <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                                                        <span className="text-sm">
                                                            {formatAddress(patient.address)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    <div className="text-sm">
                                                        <div>{patient.age}</div>
                                                        {patient.gender && (
                                                            <div className="text-gray-500 capitalize">
                                                                {patient.gender.toLowerCase()}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <AdminTableActionMenu ariaLabel={`Actions for patient ${patient.full_name}`}>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-indigo-700 hover:bg-indigo-50"
                                                            onClick={() => handleEdit(patient)}
                                                        >
                                                            <Edit size={16} aria-hidden="true" />
                                                            Edit patient
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-rose-700 hover:bg-rose-50"
                                                            onClick={() => handleDeleteClick(patient.id)}
                                                        >
                                                            <Trash2 size={16} aria-hidden="true" />
                                                            Archive patient
                                                        </Button>
                                                    </AdminTableActionMenu>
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

            {/* Edit Patient Modal */}
            <EditPatientModal
                patient={selectedPatient}
                isOpen={editModalOpen}
                onClose={() => setEditModalOpen(false)}
                onPatientUpdated={handlePatientUpdated}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action will archive the patient account. The patient will no longer appear in active lists but their data will be preserved.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Archive Patient
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}