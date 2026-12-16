import { useState, useEffect } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '@/utils/api';

import type { Specialization } from '@/types/types';

export function AddDoctorTab() {
    const navigate = useNavigate();
    const [specializations, setSpecializations] = useState<Specialization[]>([]);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        doctor_name: '',
        email: '',
        password: '',
        specialization_id: '',
        years_of_experience: '',
        consultation_fee: '',
        qualifications: '',
        about: '',
        university_graduated: '',
    });

    const [availableDays, setAvailableDays] = useState<{ [key: string]: boolean }>({
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: false,
    });

    const [profileImage, setProfileImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');

    const experienceOptions = [
        { value: '1', label: '1 Year' },
        { value: '2', label: '2 Years' },
        { value: '3', label: '3 Years' },
        { value: '4', label: '4 Years' },
        { value: '5', label: '5 Years' },
        { value: '6', label: '6 Years' },
        { value: '7', label: '7 Years' },
        { value: '8', label: '8 Years' },
        { value: '9', label: '9 Years' },
        { value: '10', label: '10+ Years' },
    ];

    const fetchSpecializations = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE_URL}/dropdown/getspecializations`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
            });

            const data = await res.json();

            if (data.isSuccess) {
                setSpecializations(data.specializations || data.data || []);
            } else {
                console.error("Failed to fetch specializations:", data.message);
                toast.error('Failed to load specializations');
            }
        } catch (error) {
            console.error("Error fetching specializations:", error);
            toast.error('Failed to load specializations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSpecializations();
    }, []);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file type and size
            if (!file.type.startsWith('image/')) {
                toast.error('Please select a valid image file');
                return;
            }
            if (file.size > 2 * 1024 * 1024) { // 2MB
                toast.error('Image size should be less than 2MB');
                return;
            }

            setProfileImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeImage = () => {
        setProfileImage(null);
        setImagePreview('');
    };

    const handleDayChange = (day: string) => {
        setAvailableDays(prev => ({
            ...prev,
            [day]: !prev[day]
        }));
    };

    const getSelectedDays = (): string[] => {
        return Object.entries(availableDays)
            .filter(([_, isSelected]) => isSelected)
            .map(([day]) => day.charAt(0).toUpperCase() + day.slice(1)); // Capitalize first letter
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Validate required fields
            if (!formData.doctor_name || !formData.email || !formData.password ||
                !formData.specialization_id || !formData.years_of_experience ||
                !formData.consultation_fee || !formData.qualifications) {
                toast.error('Please fill in all required fields');
                setLoading(false);
                return;
            }

            // Validate available days
            const selectedDays = getSelectedDays();
            if (selectedDays.length === 0) {
                toast.error('Please select at least one available day');
                setLoading(false);
                return;
            }

            // Create form data for file upload
            const submitData = new FormData();
            submitData.append('doctor_name', formData.doctor_name);
            submitData.append('email', formData.email);
            submitData.append('password', formData.password);
            submitData.append('specialization_id', formData.specialization_id);
            submitData.append('years_of_experience', formData.years_of_experience);
            submitData.append('consultation_fee', formData.consultation_fee);
            submitData.append('qualifications', formData.qualifications);

            if (formData.about) {
                submitData.append('about', formData.about);
            }
            if (formData.university_graduated) {
                submitData.append('university_graduated', formData.university_graduated);
            }

            selectedDays.forEach(day => {
                submitData.append('available_days[]', day);
            });

            if (profileImage) {
                submitData.append('profile_img', profileImage);
            }

            const response = await fetch(`${API_BASE_URL}/createdoctor`, {
                method: 'POST',
                body: submitData,
            });

            const result = await response.json();

            if (result.isSuccess) {
                toast.success('Doctor created successfully!');
                navigate("/admin")
                // Reset form
                setFormData({
                    doctor_name: '',
                    email: '',
                    password: '',
                    specialization_id: '',
                    years_of_experience: '',
                    consultation_fee: '',
                    qualifications: '',
                    about: '',
                    university_graduated: '',
                });
                setAvailableDays({
                    monday: false,
                    tuesday: false,
                    wednesday: false,
                    thursday: false,
                    friday: false,
                    saturday: false,
                    sunday: false,
                });
                setProfileImage(null);
                setImagePreview('');
            } else {
                toast.error(result.message || 'Failed to create doctor');
            }
        } catch (error) {
            console.error('Error creating doctor:', error);
            toast.error('Failed to create doctor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8">
            <h1 className="text-2xl mb-6">Add Doctor</h1>

            <form onSubmit={handleSubmit} className="bg-white rounded-lg border p-8 w-full ">
                {/* Upload Picture */}
                <div className="mb-6">
                    <Label>Upload doctor picture</Label>
                    <div className="mt-2 flex items-start gap-4">
                        <label className="cursor-pointer">
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/jpg"
                                onChange={handleImageChange}
                                className="hidden"
                            />
                            <div className="w-24 h-24 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center hover:bg-gray-200 transition-colors">
                                {imagePreview ? (
                                    <div className="relative">
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-20 h-20 object-cover rounded-lg"
                                        />
                                    </div>
                                ) : (
                                    <Upload className="text-gray-400" size={32} />
                                )}
                            </div>
                        </label>
                        {imagePreview && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={removeImage}
                                className="text-red-600 hover:text-red-700"
                            >
                                <X size={16} className="mr-1" />
                                Remove
                            </Button>
                        )}
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                        Supported formats: JPEG, PNG, JPG. Max size: 2MB
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    {/* Doctor Name */}
                    <div>
                        <Label htmlFor="doctor_name">Doctor Name *</Label>
                        <Input
                            id="doctor_name"
                            placeholder="Enter doctor's full name"
                            value={formData.doctor_name}
                            onChange={(e) => setFormData({ ...formData, doctor_name: e.target.value })}
                            required
                        />
                    </div>

                    {/* Specialization */}
                    <div>
                        <Label htmlFor="specialization_id">Specialization *</Label>
                        <Select
                            value={formData.specialization_id}
                            onValueChange={(value) => setFormData({ ...formData, specialization_id: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select specialization" />
                            </SelectTrigger>
                            <SelectContent>
                                {specializations.map((specialization) => (
                                    <SelectItem key={specialization.id} value={specialization.id.toString()}>
                                        {specialization.specialization_name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    {/* Email */}
                    <div>
                        <Label htmlFor="email">Email *</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="Enter email address"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <Label htmlFor="password">Password *</Label>
                        <Input
                            id="password"
                            type="password"
                            placeholder="Set password (min. 6 characters)"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            minLength={6}
                            required
                        />
                    </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    {/* Years of Experience */}
                    <div>
                        <Label htmlFor="years_of_experience">Years of Experience *</Label>
                        <Select
                            value={formData.years_of_experience}
                            onValueChange={(value) => setFormData({ ...formData, years_of_experience: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select experience" />
                            </SelectTrigger>
                            <SelectContent>
                                {experienceOptions.map((exp) => (
                                    <SelectItem key={exp.value} value={exp.value}>
                                        {exp.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Consultation Fee */}
                    <div>
                        <Label htmlFor="consultation_fee">Consultation Fee ($) *</Label>
                        <Input
                            id="consultation_fee"
                            type="number"
                            placeholder="Enter consultation fee"
                            value={formData.consultation_fee}
                            onChange={(e) => setFormData({ ...formData, consultation_fee: e.target.value })}
                            min="0"
                            step="0.01"
                            required
                        />
                    </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    {/* Qualifications */}
                    <div>
                        <Label htmlFor="qualifications">Qualifications *</Label>
                        <Input
                            id="qualifications"
                            placeholder="e.g., MBBS, MD, etc."
                            value={formData.qualifications}
                            onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                            required
                        />
                    </div>

                    {/* University Graduated */}
                    <div>
                        <Label htmlFor="university_graduated">University Graduated</Label>
                        <Input
                            id="university_graduated"
                            placeholder="Enter university name"
                            value={formData.university_graduated}
                            onChange={(e) => setFormData({ ...formData, university_graduated: e.target.value })}
                        />
                    </div>
                </div>

                {/* Available Days */}
                <div className="mb-6">
                    <Label>Available Days *</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                        {Object.keys(availableDays).map((day) => (
                            <div key={day} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`day-${day}`}
                                    checked={availableDays[day]}
                                    onCheckedChange={() => handleDayChange(day)}
                                />
                                <Label
                                    htmlFor={`day-${day}`}
                                    className="text-sm font-normal capitalize cursor-pointer"
                                >
                                    {day}
                                </Label>
                            </div>
                        ))}
                    </div>
                </div>

                {/* About Doctor */}
                <div className="mb-6">
                    <Label htmlFor="about">About Doctor</Label>
                    <Textarea
                        id="about"
                        placeholder="Write about the doctor's background, expertise, etc."
                        rows={4}
                        value={formData.about}
                        onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                    />
                </div>

                <Button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700"
                    disabled={loading}
                >
                    {loading ? 'Creating Doctor...' : 'Add Doctor'}
                </Button>
            </form>
        </div>
    );
}