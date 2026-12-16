import { useState, useEffect } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import API_BASE_URL from "@/utils/api";
import type { Specialization, Doctor } from "@/types/types";

interface EditDoctorModalProps {
  doctor: Doctor | null;
  isOpen: boolean;
  onClose: () => void;
  onDoctorUpdated: () => void;
  specializations: Specialization[];
}

interface EditDoctorFormData {
  doctor_name: string;
  email: string;
  password: string;
  confirm_password: string;
  specialization_id: string;
  years_of_experience: string;
  consultation_fee: string;
  qualifications: string;
  about: string;
  university_graduated: string;
}

export function EditDoctorModal({
  doctor,
  isOpen,
  onClose,
  onDoctorUpdated,
  specializations,
}: EditDoctorModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<EditDoctorFormData>({
    doctor_name: "",
    email: "",
    password: "",
    confirm_password: "",
    specialization_id: "",
    years_of_experience: "",
    consultation_fee: "",
    qualifications: "",
    about: "",
    university_graduated: "",
  });

  const [availableDays, setAvailableDays] = useState<{
    [key: string]: boolean;
  }>({
    monday: false,
    tuesday: false,
    wednesday: false,
    thursday: false,
    friday: false,
    saturday: false,
    sunday: false,
  });

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  const experienceOptions = [
    { value: "1", label: "1 Year" },
    { value: "2", label: "2 Years" },
    { value: "3", label: "3 Years" },
    { value: "4", label: "4 Years" },
    { value: "5", label: "5 Years" },
    { value: "6", label: "6 Years" },
    { value: "7", label: "7 Years" },
    { value: "8", label: "8 Years" },
    { value: "9", label: "9 Years" },
    { value: "10", label: "10+ Years" },
  ];

  // Initialize form with doctor data when modal opens
  useEffect(() => {
    if (doctor && isOpen) {
      setFormData({
        doctor_name: doctor.doctor_name || "",
        email: doctor.email || "",
        password: "",
        confirm_password: "",
        specialization_id: doctor.specialization_id?.toString() || "",
        years_of_experience: doctor.years_of_experience?.toString() || "",
        consultation_fee: doctor.consultation_fee || "",
        qualifications: doctor.qualifications || "",
        about: doctor.about || "",
        university_graduated: doctor.university_graduated || "",
      });

      // Set available days
      const daysState: { [key: string]: boolean } = {
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: false,
      };

      doctor.available_days?.forEach((day) => {
        const dayLower = day.day_of_week.toLowerCase();
        if (daysState.hasOwnProperty(dayLower)) {
          daysState[dayLower] = true;
        }
      });

      setAvailableDays(daysState);

      // Set image preview if exists
      if (doctor.profile_img) {
        setImagePreview(doctor.profile_img);
      } else {
        setImagePreview("");
      }
      setProfileImage(null);
    }
  }, [doctor, isOpen]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please select a valid image file");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Image size should be less than 2MB");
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
    setImagePreview(
      doctor?.profile_img ? `${API_BASE_URL}/${doctor.profile_img}` : "",
    );
  };

  const handleDayChange = (day: string) => {
    setAvailableDays((prev) => ({
      ...prev,
      [day]: !prev[day],
    }));
  };

  const getSelectedDays = (): string[] => {
    return Object.entries(availableDays)
      .filter(([_, isSelected]) => isSelected)
      .map(([day]) => day.charAt(0).toUpperCase() + day.slice(1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!doctor) return;

      // Validate required fields
      if (
        !formData.doctor_name ||
        !formData.email ||
        !formData.specialization_id ||
        !formData.years_of_experience ||
        !formData.consultation_fee ||
        !formData.qualifications
      ) {
        toast.error("Please fill in all required fields");
        setLoading(false);
        return;
      }

      // Validate password confirmation
      if (
        formData.password &&
        formData.password !== formData.confirm_password
      ) {
        toast.error("Passwords do not match");
        setLoading(false);
        return;
      }

      // Validate available days
      const selectedDays = getSelectedDays();
      if (selectedDays.length === 0) {
        toast.error("Please select at least one available day");
        setLoading(false);
        return;
      }

      // Create form data for file upload
      const submitData = new FormData();
      submitData.append("doctor_name", formData.doctor_name);
      submitData.append("email", formData.email);
      submitData.append("specialization_id", formData.specialization_id);
      submitData.append("years_of_experience", formData.years_of_experience);
      submitData.append("consultation_fee", formData.consultation_fee);
      submitData.append("qualifications", formData.qualifications);

      if (formData.password) {
        submitData.append("password", formData.password);
        submitData.append("password_confirmation", formData.confirm_password);
      }

      if (formData.about) {
        submitData.append("about", formData.about);
      }
      if (formData.university_graduated) {
        submitData.append(
          "university_graduated",
          formData.university_graduated,
        );
      }

      selectedDays.forEach((day) => {
        submitData.append("available_days[]", day);
      });

      if (profileImage) {
        submitData.append("profile_img", profileImage);
      }

      const response = await fetch(
        `${API_BASE_URL}/updatedoctor/${doctor.id}`,
        {
          method: "POST",
          body: submitData,
        },
      );

      const result = await response.json();

      if (result.isSuccess) {
        toast.success("Doctor updated successfully!");
        onDoctorUpdated();
        onClose();
      } else {
        toast.error(result.message || "Failed to update doctor");
      }
    } catch (error) {
      console.error("Error updating doctor:", error);
      toast.error("Failed to update doctor");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-y-auto w-full">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">Edit Doctor</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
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
                onChange={(e) =>
                  setFormData({ ...formData, doctor_name: e.target.value })
                }
                required
              />
            </div>

            {/* Specialization */}
          <div>
  <Label htmlFor="specialization_id">Specialization *</Label>
  <Select
    key={formData.specialization_id}
    value={formData.specialization_id}
    onValueChange={(value) =>
      setFormData({ ...formData, specialization_id: value })
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select specialization" />
    </SelectTrigger>
    <SelectContent>
      {specializations.map((spec) => (
        <SelectItem
          key={spec.id}
          value={String(spec.id)}   // 🔥 ensure string
        >
          {spec.specialization_name}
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
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                required
              />
            </div>

            {/* Years of Experience */}
            <div>
              <Label htmlFor="years_of_experience">Years of Experience *</Label>
              <Select
                key={formData.years_of_experience}
                value={formData.years_of_experience}
                onValueChange={(value) =>
                  setFormData({ ...formData, years_of_experience: value })
                }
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
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Consultation Fee */}
            <div>
              <Label htmlFor="consultation_fee">Consultation Fee ($) *</Label>
              <Input
                id="consultation_fee"
                type="number"
                placeholder="Enter consultation fee"
                value={formData.consultation_fee}
                onChange={(e) =>
                  setFormData({ ...formData, consultation_fee: e.target.value })
                }
                min="0"
                step="0.01"
                required
              />
            </div>

            {/* Qualifications */}
            <div>
              <Label htmlFor="qualifications">Qualifications *</Label>
              <Input
                id="qualifications"
                placeholder="e.g., MBBS, MD, etc."
                value={formData.qualifications}
                onChange={(e) =>
                  setFormData({ ...formData, qualifications: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Password */}
            <div>
              <Label htmlFor="password">
                New Password (leave blank to keep current)
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter new password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                minLength={6}
              />
            </div>

            {/* Confirm Password */}
            <div>
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <Input
                id="confirm_password"
                type="password"
                placeholder="Confirm new password"
                value={formData.confirm_password}
                onChange={(e) =>
                  setFormData({ ...formData, confirm_password: e.target.value })
                }
                minLength={6}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* University Graduated */}
            <div>
              <Label htmlFor="university_graduated">University Graduated</Label>
              <Input
                id="university_graduated"
                placeholder="Enter university name"
                value={formData.university_graduated}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    university_graduated: e.target.value,
                  })
                }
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
                    id={`edit-day-${day}`}
                    checked={availableDays[day]}
                    onCheckedChange={() => handleDayChange(day)}
                  />
                  <Label
                    htmlFor={`edit-day-${day}`}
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
              onChange={(e) =>
                setFormData({ ...formData, about: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700"
              disabled={loading}
            >
              {loading ? "Updating Doctor..." : "Update Doctor"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
