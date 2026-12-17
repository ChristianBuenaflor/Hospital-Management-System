// src/pages/DoctorProfile.tsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    GraduationCap,
    CalendarDays,
    Briefcase,
    Save,
    Camera,
    User,
    Lock,
    Mail,
    Stethoscope,
    Wallet
} from 'lucide-react'
import API_BASE_URL from '@/utils/api'
import { getProfileImageUrl } from '@/utils/profileImage'
import { toast } from 'sonner'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'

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
    profile_img: string | null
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

    const formatFee = (fee: string) => {
        const amount = Number(fee)
        return Number.isFinite(amount)
            ? new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
            : fee
    }

    // Fetch doctor profile
    const fetchProfile = useCallback(async () => {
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
                        setImagePreview(getProfileImageUrl(data.data.profile_img))
                    }
                } else {
                    toast.error(data.message || 'Unable to load your profile.')
                }
            } else {
                console.error('Failed to fetch doctor profile, status:', response.status)
                toast.error('Unable to load your profile. Please try again.')
            }
        } catch (error) {
            console.error('Error fetching doctor profile:', error)
            toast.error('Unable to load your profile. Please check your connection.')
        } finally {
            setIsLoading(false)
        }
    }, [navigate])

    useEffect(() => {
        fetchProfile()
    }, [fetchProfile])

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
                toast.error('Please select an image file (JPEG, PNG, JPG)')
                return
            }
            if (file.size > 2 * 1024 * 1024) {
                toast.error('Image size should be less than 2MB')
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
            prev.some(availableDay => availableDay.toLowerCase() === day.toLowerCase())
                ? prev.filter(availableDay => availableDay.toLowerCase() !== day.toLowerCase())
                : [...prev, day]
        )
    }

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()

        // Validate passwords match
        if (formData.password && formData.password !== formData.password_confirmation) {
            toast.error('Passwords do not match')
            return
        }

        // Validate password length if provided
        if (formData.password && formData.password.length < 6) {
            toast.error('Password must be at least 6 characters long')
            return
        }

        // Validate at least one available day
        if (availability.length === 0) {
            toast.error('Please select at least one available day')
            return
        }

        if (!formData.doctor_name.trim() || !formData.email.trim() || !formData.consultation_fee) {
            toast.error('Name, email, and consultation fee are required')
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
                if (result.data?.profile_img) {
                    setImagePreview(getProfileImageUrl(result.data.profile_img))
                }
                toast.success('Profile updated successfully')
            } else {
                toast.error(result.message || 'Failed to update profile')
            }
        } catch (error) {
            console.error('Error updating profile:', error)
            toast.error('Error updating profile. Please try again.')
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
            setImagePreview(getProfileImageUrl(profile.profile_img))
            setSelectedImage(null)
        }
        setIsEditing(false)
    }

    if (isLoading) {
        return (
            <div className="p-4 sm:p-6 lg:p-8">
                <div className="mx-auto max-w-6xl rounded-xl border bg-white py-14 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                    <p className="mt-4 text-sm text-gray-600">Loading profile...</p>
                </div>
            </div>
        )
    }

    if (!profile) {
        return (
            <div className="p-4 sm:p-6 lg:p-8">
                <div className="mx-auto max-w-6xl rounded-xl border bg-white p-8 text-center">
                    <h1 className="text-xl font-semibold text-gray-900">Profile unavailable</h1>
                    <p className="mt-2 text-sm text-gray-600">Your profile could not be loaded.</p>
                    <Button type="button" className="mt-4 bg-indigo-600 hover:bg-indigo-700" onClick={() => {
                        setIsLoading(true)
                        fetchProfile()
                    }}>
                        Try again
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-full bg-slate-50 p-4 pb-24 sm:p-6 lg:p-8">
            <header className="mx-auto mb-5 max-w-6xl">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">My Profile</h1>
                <p className="mt-1 text-sm text-gray-600">Manage the professional information patients see when choosing a doctor.</p>
            </header>

            <main className="mx-auto max-w-6xl space-y-5">
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
                    <div className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)_220px] md:items-center">
                        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-indigo-50 ring-4 ring-indigo-50/70 sm:h-32 sm:w-32">
                            {imagePreview || getProfileImageUrl(profile.profile_img) ? (
                                <img
                                    src={imagePreview || getProfileImageUrl(profile.profile_img) || undefined}
                                    alt={`${profile.doctor_name} profile`}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <User className="h-14 w-14 text-indigo-600" aria-hidden="true" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-indigo-700">{profile.specialization?.specialization_name || 'Specialty not provided'}</p>
                            <h2 className="mt-1 break-words text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{profile.doctor_name}</h2>
                            <p className="mt-2 text-sm text-gray-600">{profile.qualifications || 'Professional credentials not provided'}</p>
                            <p className="mt-3 inline-flex items-center gap-2 text-sm text-gray-600">
                                <Mail className="h-4 w-4 text-gray-400" aria-hidden="true" />
                                <span className="break-all">{profile.email}</span>
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <span className="inline-flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                                    <Briefcase className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                                    {profile.years_of_experience} years of experience
                                </span>
                                {profile.university_graduated && (
                                    <span className="inline-flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                                        <GraduationCap className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                                        <span className="max-w-64 truncate">{profile.university_graduated}</span>
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                            <div className="flex items-center gap-2 text-sm font-medium text-indigo-800">
                                <Wallet className="h-4 w-4" aria-hidden="true" />
                                Consultation fee
                            </div>
                            <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">{formatFee(profile.consultation_fee)}</p>
                            <p className="mt-1 text-xs leading-5 text-gray-600">Currency is not included in the profile data.</p>
                        </div>
                    </div>
                    <div className="mt-6 flex justify-end border-t pt-4">
                        <Button type="button" onClick={() => setIsEditing(true)} className="bg-indigo-600 hover:bg-indigo-700">
                            <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
                            Edit profile
                        </Button>
                    </div>
                </section>

                <div className="grid gap-5 lg:grid-cols-3">
                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">
                        <div className="mb-3 flex items-center gap-2">
                            <User className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                            <h2 className="font-semibold text-gray-900">About</h2>
                        </div>
                        <p className="whitespace-pre-line text-sm leading-6 text-gray-600">
                            {profile.about || 'No professional introduction has been added.'}
                        </p>
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="mb-3 flex items-center gap-2">
                            <Briefcase className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                            <h2 className="font-semibold text-gray-900">Experience</h2>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{profile.years_of_experience} years</p>
                        <p className="mt-1 text-sm text-gray-600">Professional experience</p>
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="mb-3 flex items-center gap-2">
                            <GraduationCap className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                            <h2 className="font-semibold text-gray-900">Education and qualifications</h2>
                        </div>
                        <p className="font-medium text-gray-900">{profile.university_graduated || 'Education not provided'}</p>
                        <p className="mt-2 text-sm leading-6 text-gray-600">{profile.qualifications || 'Qualifications not provided'}</p>
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">
                        <div className="mb-3 flex items-center gap-2">
                            <Stethoscope className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                            <h2 className="font-semibold text-gray-900">Specialization</h2>
                        </div>
                        <p className="font-medium text-gray-900">{profile.specialization?.specialization_name || 'Specialty not provided'}</p>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                            {profile.specialization?.description || 'No specialization description is available.'}
                        </p>
                        {profile.specialization?.common_conditions && (
                            <div className="mt-4 border-t pt-3">
                                <p className="text-xs font-semibold text-gray-500">Common conditions</p>
                                <p className="mt-1 text-sm leading-6 text-gray-700">{profile.specialization.common_conditions}</p>
                            </div>
                        )}
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-3">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                                <CalendarDays className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                                <h2 className="font-semibold text-gray-900">Weekly availability</h2>
                            </div>
                            <p className="text-xs text-gray-500">Available weekdays sync with the patient booking calendar.</p>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                            {weekDays.map((day) => {
                                const isAvailable = availability.some(availableDay => availableDay.toLowerCase() === day.toLowerCase())
                                return (
                                    <div key={day} className={`rounded-xl border p-3 ${isAvailable ? 'border-indigo-100 bg-indigo-50/60' : 'border-gray-200 bg-gray-50'}`}>
                                        <p className="text-sm font-semibold text-gray-900">{day}</p>
                                        <p className={`mt-2 text-xs font-medium ${isAvailable ? 'text-indigo-700' : 'text-gray-500'}`}>
                                            {isAvailable ? 'Available' : 'Unavailable'}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500">{isAvailable ? 'Hours not provided' : '—'}</p>
                                    </div>
                                )
                            })}
                        </div>
                        <p className="mt-3 text-xs leading-5 text-gray-500">
                            The current profile data stores weekdays only; consultation hours are not available to display or edit.
                        </p>
                    </section>
                </div>
            </main>

            <Dialog open={isEditing} onOpenChange={(open) => !open && cancelEdit()}>
                <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                    <DialogHeader className="border-b pb-4 pr-8">
                        <DialogTitle className="text-xl">Edit profile</DialogTitle>
                        <DialogDescription>Update the information and available weekdays saved to your doctor profile.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-5 pt-1">
                        <section className="rounded-xl border p-4 sm:p-5">
                            <div className="mb-4">
                                <h2 className="font-semibold text-gray-900">Basic information</h2>
                                <p className="mt-1 text-sm text-gray-600">Your name, email, profile photo, and specialty.</p>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
                                <div className="flex items-center gap-3 sm:block">
                                    <label
                                        htmlFor="profile-image"
                                        className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 transition-colors hover:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2"
                                    >
                                        <input
                                            id="profile-image"
                                            type="file"
                                            accept="image/jpeg,image/png,image/jpg"
                                            onChange={handleImageChange}
                                            className="sr-only"
                                        />
                                        {imagePreview ? (
                                            <img src={imagePreview} alt={`${profile.doctor_name} profile preview`} className="h-full w-full object-cover" />
                                        ) : (
                                            <Camera className="h-6 w-6 text-gray-400" aria-hidden="true" />
                                        )}
                                    </label>
                                    <p className="text-xs text-gray-500 sm:mt-2 sm:max-w-20">JPEG or PNG, up to 2 MB</p>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="doctor_name">Full name *</Label>
                                        <Input id="doctor_name" name="doctor_name" value={formData.doctor_name} onChange={handleInputChange} required />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email address *</Label>
                                        <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required />
                                    </div>
                                    <div className="space-y-2 sm:col-span-2">
                                        <Label htmlFor="specialization">Medical specialty</Label>
                                        <Input id="specialization" value={profile.specialization?.specialization_name || 'Not provided'} readOnly className="bg-gray-50" />
                                        <p className="text-xs text-gray-500">Specialty changes are not supported by the current profile update API.</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border p-4 sm:p-5">
                            <div className="mb-4">
                                <h2 className="font-semibold text-gray-900">Professional details</h2>
                                <p className="mt-1 text-sm text-gray-600">Education, credentials, experience, and biography.</p>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="years_of_experience">Years of experience *</Label>
                                    <Input id="years_of_experience" name="years_of_experience" type="number" min="0" value={formData.years_of_experience} onChange={handleInputChange} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="consultation_fee">Consultation fee amount *</Label>
                                    <Input id="consultation_fee" name="consultation_fee" type="number" min="0" step="0.01" value={formData.consultation_fee} onChange={handleInputChange} required />
                                    <p className="text-xs text-gray-500">The current profile API does not include a currency code.</p>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="university_graduated">Education</Label>
                                    <Input id="university_graduated" name="university_graduated" value={formData.university_graduated} onChange={handleInputChange} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="qualifications">Qualifications</Label>
                                    <Input id="qualifications" name="qualifications" value={formData.qualifications} onChange={handleInputChange} />
                                </div>
                                <div className="space-y-2 sm:col-span-2">
                                    <Label htmlFor="about">About / professional introduction</Label>
                                    <Textarea id="about" name="about" rows={4} value={formData.about} onChange={handleInputChange} />
                                </div>
                                <div className="rounded-lg bg-gray-50 p-3 sm:col-span-2">
                                    <p className="text-sm font-medium text-gray-800">Specialization details</p>
                                    <p className="mt-1 text-sm text-gray-600">{profile.specialization?.description || 'No description available.'}</p>
                                    {profile.specialization?.common_conditions && (
                                        <p className="mt-2 text-sm text-gray-600">
                                            <span className="font-medium text-gray-700">Common conditions:</span> {profile.specialization.common_conditions}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border p-4 sm:p-5">
                            <div className="mb-4 flex items-center gap-2">
                                <Lock className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                                <div>
                                    <h2 className="font-semibold text-gray-900">Change password</h2>
                                    <p className="text-sm text-gray-600">Leave blank to keep your current password.</p>
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="password">New password</Label>
                                    <Input id="password" name="password" type="password" autoComplete="new-password" value={formData.password} onChange={handleInputChange} minLength={6} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password_confirmation">Confirm new password</Label>
                                    <Input id="password_confirmation" name="password_confirmation" type="password" autoComplete="new-password" value={formData.password_confirmation} onChange={handleInputChange} minLength={6} />
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border p-4 sm:p-5">
                            <div className="mb-4 flex items-center gap-2">
                                <CalendarDays className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                                <div>
                                    <h2 className="font-semibold text-gray-900">Available weekdays</h2>
                                    <p className="text-sm text-gray-600">Choose the days patients can book with you.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {weekDays.map((day) => {
                                    const isAvailable = availability.some(availableDay => availableDay.toLowerCase() === day.toLowerCase())
                                    return (
                                        <button
                                            key={day}
                                            type="button"
                                            aria-pressed={isAvailable}
                                            onClick={() => toggleDay(day)}
                                            className={`flex min-h-12 items-center justify-between rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                                                isAvailable
                                                    ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                                                    : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'
                                            }`}
                                        >
                                            {day}
                                            <span className="text-xs">{isAvailable ? 'Available' : 'Off'}</span>
                                        </button>
                                    )
                                })}
                            </div>
                            <p className="mt-3 text-xs leading-5 text-gray-500">
                                Weekday changes are saved to the same availability data used by patient booking. Start and end hours are not editable through the current API.
                            </p>
                        </section>

                        <DialogFooter className="border-t pt-4">
                            <Button type="button" variant="outline" onClick={cancelEdit} disabled={isUpdating}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={isUpdating}>
                                <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                                {isUpdating ? 'Saving...' : 'Save changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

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
        </div>
    )
}

export default DoctorProfile