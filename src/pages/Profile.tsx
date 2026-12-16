// src/pages/Profile.tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from './components/Header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Camera, Save, User, Mail, Phone, MapPin, Calendar, VenusAndMars } from 'lucide-react'
import API_BASE_URL from '@/utils/api'

import type { PatientProfile } from '@/types/types'

interface ApiResponse {
    isSuccess: boolean
    message: string
    data?: PatientProfile
}

const Profile = () => {
    const navigate = useNavigate()
    const [, setProfile] = useState<PatientProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isUpdating, setIsUpdating] = useState(false)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [selectedImage, setSelectedImage] = useState<File | null>(null)
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
        age: '',
        gender: '',
        address: '',
        password: '',
        password_confirmation: '',
    })

    // Fetch patient profile
    const fetchProfile = async () => {
        try {
            const token = localStorage.getItem('token')
            const userData = localStorage.getItem('user')

            if (!token || !userData) {
                navigate('/patient')
                return
            }

            // Since we don't have a GET profile endpoint, we'll use the user data from localStorage
            // and enhance it with additional fields if needed
            const user = JSON.parse(userData)
            setProfile(user)
            setFormData({
                full_name: user.full_name || '',
                email: user.email || '',
                phone_number: user.phone_number || '',
                age: user.age?.toString() || '',
                gender: user.gender || '',
                address: user.address || '',
                password: '',
                password_confirmation: '',
            })

            if (user.profile_img) {
                setImagePreview(user.profile_img)
            }
        } catch (error) {
            console.error('Error fetching profile:', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchProfile()
    }, [])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            // Check file type and size
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file')
                return
            }
            if (file.size > 2 * 1024 * 1024) { // 2MB limit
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

    const handleSubmit = async (e: React.FormEvent) => {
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

        try {
            setIsUpdating(true)
            const token = localStorage.getItem('token')
            const userData = localStorage.getItem('user')

            if (!token || !userData) {
                navigate('/patient')
                return
            }

            const user = JSON.parse(userData)
            const patientId = user.id

            // Create FormData for file upload
            const submitData = new FormData()
            submitData.append('full_name', formData.full_name)
            submitData.append('email', formData.email)
            submitData.append('phone_number', formData.phone_number)
            submitData.append('age', formData.age)
            submitData.append('gender', formData.gender)
            submitData.append('address', formData.address)

            if (formData.password) {
                submitData.append('password', formData.password)
                submitData.append('password_confirmation', formData.password_confirmation)
            }

            if (selectedImage) {
                submitData.append('profile_img', selectedImage)
            }

            const response = await fetch(`${API_BASE_URL}/updateprofile/${patientId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
                body: submitData,
            })

            const result: ApiResponse = await response.json()

            if (response.ok && result.isSuccess) {
                // Update local storage with new data
                const updatedUser = {
                    ...user,
                    full_name: formData.full_name,
                    email: formData.email,
                    phone_number: formData.phone_number,
                    age: parseInt(formData.age) || user.age,
                    gender: formData.gender || user.gender,
                    address: formData.address || user.address,
                    profile_img: result.data?.profile_img || user.profile_img,
                }

                localStorage.setItem('user', JSON.stringify(updatedUser))
                setProfile(updatedUser)

                alert('Profile updated successfully!')

                // Clear password fields
                setFormData(prev => ({
                    ...prev,
                    password: '',
                    password_confirmation: ''
                }))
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

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header />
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
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header Section */}
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-semibold text-gray-700">My Profile</h2>
                </div>

                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Profile Image Section */}
                        <div className="flex flex-col items-center mb-8">
                            <div className="relative">
                                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-indigo-100 flex items-center justify-center">
                                            <User className="h-16 w-16 text-indigo-600" />
                                        </div>
                                    )}
                                </div>
                                <label
                                    htmlFor="profile-image"
                                    className="absolute bottom-2 right-2 bg-indigo-600 text-white p-2 rounded-full cursor-pointer hover:bg-indigo-700 transition-colors"
                                >
                                    <Camera className="h-4 w-4" />
                                    <input
                                        id="profile-image"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                            <p className="text-sm text-gray-500 mt-2">
                                Click the camera icon to change your profile picture
                            </p>
                            <p className="text-xs text-gray-400">
                                JPG, PNG, max 2MB
                            </p>
                        </div>

                        {/* Personal Information Section */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Full Name */}
                            <div className="space-y-2">
                                <Label htmlFor="full_name" className="flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Full Name *
                                </Label>
                                <Input
                                    id="full_name"
                                    name="full_name"
                                    type="text"
                                    value={formData.full_name}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter your full name"
                                />
                            </div>

                            {/* Email */}
                            <div className="space-y-2">
                                <Label htmlFor="email" className="flex items-center gap-2">
                                    <Mail className="h-4 w-4" />
                                    Email Address *
                                </Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter your email address"
                                />
                            </div>

                            {/* Phone Number */}
                            <div className="space-y-2">
                                <Label htmlFor="phone_number" className="flex items-center gap-2">
                                    <Phone className="h-4 w-4" />
                                    Phone Number
                                </Label>
                                <Input
                                    id="phone_number"
                                    name="phone_number"
                                    type="tel"
                                    value={formData.phone_number}
                                    onChange={handleInputChange}
                                    placeholder="Enter your phone number"
                                />
                            </div>

                            {/* Age */}
                            <div className="space-y-2">
                                <Label htmlFor="age" className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Age
                                </Label>
                                <Input
                                    id="age"
                                    name="age"
                                    type="number"
                                    min="0"
                                    max="120"
                                    value={formData.age}
                                    onChange={handleInputChange}
                                    placeholder="Enter your age"
                                />
                            </div>

                            {/* Gender */}
                            <div className="space-y-2">
                                <Label htmlFor="gender" className="flex items-center gap-2">
                                    <VenusAndMars className="h-4 w-4" />
                                    Gender
                                </Label>
                                <select
                                    id="gender"
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleInputChange}
                                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            {/* Address */}
                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="address" className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4" />
                                    Address
                                </Label>
                                <textarea
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    rows={3}
                                    placeholder="Enter your full address"
                                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                                />
                            </div>
                        </div>

                        {/* Password Change Section */}
                        <div className="border-t pt-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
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
                                <div className="space-y-2">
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

                        {/* Submit Button */}
                        <div className="flex justify-end gap-4 pt-6 border-t">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => navigate('/appointments')}
                                disabled={isUpdating}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isUpdating}
                                className="bg-indigo-600 hover:bg-indigo-700"
                            >
                                <Save className="h-4 w-4 mr-2" />
                                {isUpdating ? 'Updating...' : 'Update Profile'}
                            </Button>
                        </div>
                    </form>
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
                            onClick={() => navigate('/appointments')}
                        >
                            <div className="w-6 h-6 rounded-full bg-gray-200" />
                            <span className="text-xs">My Appointments</span>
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

export default Profile