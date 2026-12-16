// src/pages/DoctorProfile.tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    GraduationCap,

    DollarSign,
    Briefcase,
    Save,
    Camera,
    User,
    Building,
    Lock
} from 'lucide-react'
import API_BASE_URL from '@/utils/api'

interface Specialization {
    id: number
    specialization_name: string
    description: string
    common_conditions: string
}

interface AvailableDay {
    id: number
    doctor_id: number
    day_of_week: string
    created_at: string
    updated_at: string
}

interface DoctorProfile {
    id: number
    profile_img: string
    doctor_name: string
    email: string
    role: string
    specialization_id: number
    years_of_experience: number
    consultation_fee: string
    qualifications: string
    about: string
    university_graduated: string
    is_archived: number
    created_at: string
    updated_at: string
    specialization: Specialization
    available_days: AvailableDay[]
}

interface ApiResponse {
    isSuccess: boolean
    message: string
    data?: DoctorProfile
}

const DoctorProfile = () => {
    const navigate = useNavigate()
    const [profile, setProfile] = useState<DoctorProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isEditing, setIsEditing] = useState(false)
    const [isUpdating, setIsUpdating] = useState(false)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [selectedImage, setSelectedImage] = useState<File | null>(null)

    const [formData, setFormData] = useState({
        doctor_name: '',
        email: '',
        years_of_experience: '',
        consultation_fee: '',
        qualifications: '',
        about: '',
        university_graduated: '',
        password: '',
        password_confirmation: '',
    })

    const [availability, setAvailability] = useState<string[]>([])

    const weekDays = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
    ]

    // Fetch doctor profile
    const fetchProfile = async () => {
        try {
            const token = localStorage.getItem('token')

            if (!token) {
                navigate('/doctor')
                return
            }

            const response = await fetch(`${API_BASE_URL}/getmydoctorprofile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
            })

            if (response.ok) {
                const data: ApiResponse = await response.json()
                console.log('Profile API Response:', data)

                if (data.isSuccess && data.data) {
                    setProfile(data.data)
                    setFormData({
                        doctor_name: data.data.doctor_name || '',
                        email: data.data.email || '',
                        years_of_experience: data.data.years_of_experience?.toString() || '',
                        consultation_fee: data.data.consultation_fee || '',
                        qualifications: data.data.qualifications || '',
                        about: data.data.about || '',
                        university_graduated: data.data.university_graduated || '',
                        password: '',
                        password_confirmation: '',
                    })

                    // Set availability from available_days
                    if (data.data.available_days) {
                        const availableDays = data.data.available_days.map(day => day.day_of_week)
                        setAvailability(availableDays)
                    }

                    if (data.data.profile_img) {
                        setImagePreview(data.data.profile_img)
                    }
                }
            } else {
                console.error('Failed to fetch doctor profile, status:', response.status)
            }
        } catch (error) {
            console.error('Error fetching doctor profile:', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchProfile()
    }, [])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file (JPEG, PNG, JPG)')
                return
            }
            if (file.size > 2 * 1024 * 1024) {
                alert('Image size should be less than 2MB')
                return
            }

            setSelectedImage(file)
            const reader = new FileReader()
            reader.onload = (e) => {
                setImagePreview(e.target?.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const toggleDay = (day: string) => {
        setAvailability(prev =>
            prev.includes(day)
                ? prev.filter(d => d !== day)
                : [...prev, day]
        )
    }

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()

        // Validate passwords match
        if (formData.password && formData.password !== formData.password_confirmation) {
            alert('Passwords do not match')
            return
        }

        // Validate password length if provided
        if (formData.password && formData.password.length < 6) {
            alert('Password must be at least 6 characters long')
            return
        }

        // Validate at least one available day
        if (availability.length === 0) {
            alert('Please select at least one available day')
            return
        }

        try {
            setIsUpdating(true)
            const token = localStorage.getItem('token')

            if (!token) {
                navigate('/doctor')
                return
            }

            // Create FormData for the update
            const submitData = new FormData()
            submitData.append('doctor_name', formData.doctor_name)
            submitData.append('email', formData.email)
            submitData.append('years_of_experience', formData.years_of_experience)
            submitData.append('consultation_fee', formData.consultation_fee)
            submitData.append('qualifications', formData.qualifications)
            submitData.append('about', formData.about)
            submitData.append('university_graduated', formData.university_graduated)

            // Add availability days
            availability.forEach(day => {
                submitData.append('available_days[]', day)
            })

            // Add password fields if provided
            if (formData.password) {
                submitData.append('password', formData.password)
                submitData.append('password_confirmation', formData.password_confirmation)
            }

            if (selectedImage) {
                submitData.append('profile_img', selectedImage)
            }

            // Use the update endpoint from your controller
            const response = await fetch(`${API_BASE_URL}/updatedoctorprofile`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
                body: submitData,
            })

            const result = await response.json()
            console.log('Update response:', result)

            if (response.ok && result.isSuccess) {
                // Update local state with the response data
                if (result.data) {
                    setProfile(result.data)
                    setFormData(prev => ({
                        ...prev,
                        password: '',
                        password_confirmation: ''
                    }))
                }
                setIsEditing(false)
                setSelectedImage(null)
                alert('Profile updated successfully!')
            } else {
                alert(result.message || 'Failed to update profile')
            }
        } catch (error) {
            console.error('Error updating profile:', error)
            alert('Error updating profile. Please try again.')
        } finally {
            setIsUpdating(false)
        }
    }

    const cancelEdit = () => {
        // Reset form data to current profile data
        if (profile) {
            setFormData({
                doctor_name: profile.doctor_name || '',
                email: profile.email || '',
                years_of_experience: profile.years_of_experience?.toString() || '',
                consultation_fee: profile.consultation_fee || '',
                qualifications: profile.qualifications || '',
                about: profile.about || '',
                university_graduated: profile.university_graduated || '',
                password: '',
                password_confirmation: '',
            })

            // Reset availability
            if (profile.available_days) {
                const availableDays = profile.available_days.map(day => day.day_of_week)
                setAvailability(availableDays)
            }

            // Reset image
            setImagePreview(profile.profile_img || null)
            setSelectedImage(null)
        }
        setIsEditing(false)
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                        <p className="mt-4 text-gray-600">Loading profile...</p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <h1 className="text-2xl mb-6 font-semibold">My Profile</h1>
            <main className="max-w-4xl mx-auto px-4 sm:px-6">

                <div className="bg-white rounded-lg border p-8">


                    <div className="flex flex-col md:flex-row gap-8 mb-8">
                        {/* Profile Image */}
                        <div className="flex-shrink-0">
                            <div className="relative">
                                <div className="w-32 h-32 bg-indigo-100 rounded-lg overflow-hidden border-4 border-white shadow-lg">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Doctor"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-indigo-100 flex items-center justify-center">
                                            <User className="h-16 w-16 text-indigo-600" />
                                        </div>
                                    )}
                                </div>
                                {isEditing && (
                                    <label
                                        htmlFor="profile-image"
                                        className="absolute bottom-2 right-2 bg-indigo-600 text-white p-2 rounded-full cursor-pointer hover:bg-indigo-700 transition-colors"
                                    >
                                        <Camera className="h-4 w-4" />
                                        <input
                                            id="profile-image"
                                            type="file"
                                            accept="image/jpeg,image/png,image/jpg"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>
                            {isEditing && (
                                <p className="text-xs text-gray-500 mt-2 text-center max-w-[130px] mx-auto">
                                    JPEG, PNG, JPG, max 2MB
                                </p>
                            )}
                        </div>

                        {/* Profile Info */}
                        <div className="flex-1">
                            {isEditing ? (
                                <form onSubmit={handleSave} className="space-y-6">
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="doctor_name">Full Name *</Label>
                                            <Input
                                                id="doctor_name"
                                                name="doctor_name"
                                                value={formData.doctor_name}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="email">Email Address *</Label>
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="years_of_experience">Years of Experience</Label>
                                            <Input
                                                id="years_of_experience"
                                                name="years_of_experience"
                                                type="number"
                                                min="0"
                                                value={formData.years_of_experience}
                                                onChange={handleInputChange}
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="consultation_fee">Consultation Fee ($)</Label>
                                            <Input
                                                id="consultation_fee"
                                                name="consultation_fee"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={formData.consultation_fee}
                                                onChange={handleInputChange}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="specialization">Specialization</Label>
                                        <Input
                                            id="specialization"
                                            value={profile?.specialization?.specialization_name || ''}
                                            disabled
                                            className="bg-gray-50"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="university_graduated">University Graduated</Label>
                                        <Input
                                            id="university_graduated"
                                            name="university_graduated"
                                            value={formData.university_graduated}
                                            onChange={handleInputChange}
                                            placeholder="Your medical school/university"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="qualifications">Qualifications</Label>
                                        <Input
                                            id="qualifications"
                                            name="qualifications"
                                            value={formData.qualifications}
                                            onChange={handleInputChange}
                                            placeholder="MD, Cardiology Specialist, etc."
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="about">About</Label>
                                        <Textarea
                                            id="about"
                                            name="about"
                                            rows={4}
                                            value={formData.about}
                                            onChange={handleInputChange}
                                            placeholder="Tell patients about your experience and approach..."
                                        />
                                    </div>

                                    {/* Password Change Section */}
                                    <div className="border-t pt-6">
                                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                            <Lock className="h-5 w-5" />
                                            Change Password
                                        </h3>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <div>
                                                <Label htmlFor="password">New Password</Label>
                                                <Input
                                                    id="password"
                                                    name="password"
                                                    type="password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter new password (min 6 characters)"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="password_confirmation">Confirm New Password</Label>
                                                <Input
                                                    id="password_confirmation"
                                                    name="password_confirmation"
                                                    type="password"
                                                    value={formData.password_confirmation}
                                                    onChange={handleInputChange}
                                                    placeholder="Confirm new password"
                                                />
                                            </div>
                                        </div>
                                        <p className="text-sm text-gray-500 mt-2">
                                            Leave password fields blank if you don't want to change your password
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Available Days *</Label>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {weekDays.map((day) => (
                                                <button
                                                    key={day}
                                                    type="button"
                                                    onClick={() => toggleDay(day)}
                                                    className={`px-4 py-2 rounded-lg border transition-all ${availability.includes(day)
                                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                                        : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-600'
                                                        }`}
                                                >
                                                    {day.substring(0, 3).toUpperCase()}
                                                </button>
                                            ))}
                                        </div>
                                        <p className="text-sm text-gray-500 mt-2">
                                            Select at least one available day
                                        </p>
                                    </div>

                                    <div className="flex gap-3 pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={cancelEdit}
                                            className="flex-1"
                                            disabled={isUpdating}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                                            disabled={isUpdating}
                                        >
                                            <Save className="h-4 w-4 mr-2" />
                                            {isUpdating ? 'Saving...' : 'Save Changes'}
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold mb-2">{profile?.doctor_name}</h2>
                                        <p className="text-gray-600 text-lg">
                                            {profile?.specialization?.specialization_name}
                                        </p>
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <Briefcase size={18} />
                                            <span>{profile?.years_of_experience || 0} years experience</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <DollarSign size={18} />
                                            <span>${profile?.consultation_fee || 0} consultation fee</span>
                                        </div>
                                    </div>

                                    {profile?.university_graduated && (
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <Building size={18} />
                                            <span>{profile.university_graduated}</span>
                                        </div>
                                    )}

                                    {profile?.qualifications && (
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <GraduationCap size={18} />
                                            <span>{profile.qualifications}</span>
                                        </div>
                                    )}

                                    {profile?.about && (
                                        <div>
                                            <h3 className="font-semibold mb-2">About</h3>
                                            <p className="text-gray-600 whitespace-pre-line">{profile.about}</p>
                                        </div>
                                    )}

                                    {profile?.available_days && profile.available_days.length > 0 && (
                                        <div>
                                            <h3 className="font-semibold mb-3">Available Days</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {profile.available_days.map((day) => (
                                                    <div
                                                        key={day.id}
                                                        className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg font-medium"
                                                    >
                                                        {day.day_of_week}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {profile?.specialization?.description && (
                                        <div>
                                            <h3 className="font-semibold mb-2">Specialization Details</h3>
                                            <p className="text-gray-600 mb-2">{profile.specialization.description}</p>
                                            {profile.specialization.common_conditions && (
                                                <p className="text-sm text-gray-500">
                                                    <span className="font-medium">Common conditions:</span> {profile.specialization.common_conditions}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center justify-end mb-6">
                        {!isEditing && (
                            <Button
                                onClick={() => setIsEditing(true)}
                                className="bg-indigo-600 hover:bg-indigo-700"
                            >
                                Edit Profile
                            </Button>
                        )}
                    </div>
                </div>

                {/* Bottom Navigation for Mobile */}
                <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 md:hidden">
                    <div className="flex justify-between items-center max-w-4xl mx-auto">
                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2 text-indigo-600"
                        >
                            <div className="w-6 h-6 rounded-full bg-indigo-100" />
                            <span className="text-xs">My Profile</span>
                        </Button>

                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2"
                            onClick={() => navigate('/doctor-dashboard')}
                        >
                            <div className="w-6 h-6 rounded-full bg-gray-200" />
                            <span className="text-xs">Dashboard</span>
                        </Button>

                        <Button
                            variant="ghost"
                            className="flex flex-col items-center gap-1 h-auto p-2"
                            onClick={() => {
                                localStorage.clear()
                                navigate('/')
                                window.location.reload()
                            }}
                        >
                            <div className="w-6 h-6 rounded-full bg-gray-200" />
                            <span className="text-xs">Logout</span>
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    )
}

export default DoctorProfile