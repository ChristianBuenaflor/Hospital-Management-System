import { useState, useEffect } from 'react';
import { Trash2, Edit, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EditDoctorModal } from './components/EditDoctorModal';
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
import type { Doctor, PaginationInfo, DoctorsResponse, Specialization } from '@/types/types';




export function DoctorsListTab() {
    const [doctorsList, setDoctorsList] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
    const [pagination, setPagination] = useState<PaginationInfo>({
        current_page: 1,
        per_page: "10",
        total: 0,
        last_page: 1,
        has_more_pages: false,
    });

    // Add these states to your DoctorsListTab component
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [specializations, setSpecializations] = useState<Specialization[]>([]);

    // Add this function to fetch specializations
    useEffect(() => {
        const fetchSpecializations = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/dropdown/getspecializations`);
                const data = await response.json();
                if (data.isSuccess) {
                    setSpecializations(data.specializations);
                }
            } catch (error) {
                console.error('Error fetching specializations:', error);
            }
        };

        fetchSpecializations();
    }, []);

    // Add the edit handler function
    const handleEdit = (doctor: Doctor) => {
        setSelectedDoctor(doctor);
        setEditModalOpen(true);
    };

    // Add the refresh function
    const handleDoctorUpdated = () => {
        fetchDoctors(searchTerm, pagination.current_page);
    };

    const fetchDoctors = async (search = '', page = 1) => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                search,
                page: page.toString(),
                per_page: '10',
            });

            const response = await fetch(`${API_BASE_URL}/getdoctors?${params}`);
            const data: DoctorsResponse = await response.json();
            console.log("DOCTORS FKCING", data)
            if (data.isSuccess && data.data) {
                setDoctorsList(data.data);
                setPagination(data.pagination);
            } else {
                toast.error('Failed to fetch doctors');
                setDoctorsList([]);
            }
        } catch (error) {
            console.error('Error fetching doctors:', error);
            toast.error('Failed to load doctors');
            setDoctorsList([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDoctors();
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchDoctors(searchTerm, 1);
    };

    const handleDeleteClick = (doctorId: string) => {
        setSelectedDoctorId(doctorId);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (selectedDoctorId) {
            try {
                const response = await fetch(`${API_BASE_URL}/deletedoctor/${selectedDoctorId}`, {
                    method: 'POST',
                });

                if (response.ok) {
                    setDoctorsList(doctorsList.filter(d => d.id !== selectedDoctorId));
                    toast.success('Doctor removed successfully');
                } else {
                    toast.error('Failed to delete doctor');
                }
            } catch (error) {
                console.error('Error deleting doctor:', error);
                toast.error('Failed to delete doctor');
            } finally {
                setDeleteDialogOpen(false);
                setSelectedDoctorId(null);
            }
        }
    };

    const handlePageChange = (newPage: number) => {
        fetchDoctors(searchTerm, newPage);
    };

    // const getProfileImageUrl = (profileImg: string | null) => {
    //     if (!profileImg) return null;
    //     return `${API_BASE_URL}/${profileImg}`;
    // };

    // const handleEdit = (doctorId: string) => {
    //   toast.info('Edit functionality would open a form to update doctor details');
    // };

    if (loading) {
        return (
            <div className="p-8 flex justify-center items-center min-h-64">
                <div className="text-lg">Loading doctors...</div>
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold">All Doctors</h1>
                <div className="flex items-center gap-4">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <Input
                            type="text"
                            placeholder="Search doctors..."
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

            {doctorsList.length === 0 ? (
                <div className="bg-white rounded-lg border p-8 text-center">
                    <p className="text-gray-500">No doctors found.</p>
                </div>
            ) : (
                <>
                    <div className="bg-white rounded-lg border overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Doctor</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Specialty</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Email</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Experience</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Fees</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {doctorsList.map((doctor) => {
                                        return (
                                            <tr key={doctor.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">

                                                        <img
                                                            src={doctor.profile_img}
                                                            alt={doctor.doctor_name}
                                                            className="w-10 h-10 rounded-full object-cover"
                                                        />

                                                        <div>
                                                            <span className="font-medium text-gray-900 block">{doctor.doctor_name}</span>
                                                            <span className="text-sm text-gray-500">{doctor.qualifications}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    {doctor.specialization?.specialization_name || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    {doctor.email || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    {doctor.years_of_experience} {doctor.years_of_experience === 1 ? 'Year' : 'Years'}
                                                </td>
                                                <td className="px-6 py-4 text-gray-700">
                                                    ${doctor.consultation_fee}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <AdminTableActionMenu ariaLabel={`Actions for doctor ${doctor.doctor_name}`}>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-indigo-700 hover:bg-indigo-50"
                                                            onClick={() => handleEdit(doctor)}
                                                        >
                                                            <Edit size={16} aria-hidden="true" />
                                                            Edit doctor
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-10 justify-start text-rose-700 hover:bg-rose-50"
                                                            onClick={() => handleDeleteClick(doctor.id)}
                                                        >
                                                            <Trash2 size={16} aria-hidden="true" />
                                                            Delete doctor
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
            {/* Eedit Confirmation Dialog */}
            <EditDoctorModal
                doctor={selectedDoctor}
                isOpen={editModalOpen}
                onClose={() => setEditModalOpen(false)}
                onDoctorUpdated={handleDoctorUpdated}
                specializations={specializations}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the doctor
                            from the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}