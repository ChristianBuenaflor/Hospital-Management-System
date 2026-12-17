import { useState, useEffect } from "react";
import { CalendarDays, Loader2, ShieldCheck, Stethoscope, Upload, X } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import API_BASE_URL from "@/utils/api";
import { getProfileImageUrl } from "@/utils/profileImage";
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
        setImagePreview(getProfileImageUrl(doctor.profile_img) || "");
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
    setImagePreview(getProfileImageUrl(doctor?.profile_img) || "");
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

  if (!doctor) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader className="border-b pb-4 pr-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-xl">Edit doctor profile</DialogTitle>
              <DialogDescription className="mt-1">
                Update professional details, availability, and account settings for {doctor.doctor_name}.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          <section className="flex flex-col gap-4 rounded-xl border bg-gray-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <label
                htmlFor="edit-doctor-profile-image"
                className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-white transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2"
              >
                <input
                  id="edit-doctor-profile-image"
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={handleImageChange}
                  className="sr-only"
                />
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt={`${doctor.doctor_name} profile preview`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Upload className="h-6 w-6 text-gray-400" aria-hidden="true" />
                )}
              </label>
              <div>
                <Label htmlFor="edit-doctor-profile-image" className="cursor-pointer font-semibold text-gray-900">
                  Profile photo
                </Label>
                <p className="mt-1 text-sm text-gray-600">JPEG or PNG, up to 2 MB</p>
                {profileImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeImage}
                    className="mt-1 h-8 px-2 text-gray-600"
                  >
                    <X className="mr-1 h-4 w-4" aria-hidden="true" />
                    Restore original
                  </Button>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-500 sm:ml-auto sm:max-w-xs">
              Select the photo area to choose a new profile image.
            </p>
          </section>

          <section className="rounded-xl border p-4 sm:p-5">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900">Professional details</h3>
              <p className="mt-1 text-sm text-gray-600">Doctor information shown to patients and staff.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="doctor_name">Doctor name *</Label>
                <Input
                  id="doctor_name"
                  placeholder="Enter doctor's full name"
                  value={formData.doctor_name}
                  onChange={(e) => setFormData({ ...formData, doctor_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialization_id">Specialization *</Label>
                <Select
                  value={formData.specialization_id}
                  onValueChange={(value) => setFormData({ ...formData, specialization_id: value })}
                >
                  <SelectTrigger id="specialization_id">
                    <SelectValue placeholder="Select specialization" />
                  </SelectTrigger>
                  <SelectContent>
                    {specializations.map((spec) => (
                      <SelectItem key={spec.id} value={String(spec.id)}>
                        {spec.specialization_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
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
              <div className="space-y-2">
                <Label htmlFor="years_of_experience">Years of experience *</Label>
                <Select
                  value={formData.years_of_experience}
                  onValueChange={(value) => setFormData({ ...formData, years_of_experience: value })}
                >
                  <SelectTrigger id="years_of_experience">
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
              <div className="space-y-2">
                <Label htmlFor="consultation_fee">Consultation fee *</Label>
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
              <div className="space-y-2">
                <Label htmlFor="qualifications">Qualifications *</Label>
                <Input
                  id="qualifications"
                  placeholder="e.g., MBBS, MD"
                  value={formData.qualifications}
                  onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="university_graduated">University graduated</Label>
                <Input
                  id="university_graduated"
                  placeholder="Enter university name"
                  value={formData.university_graduated}
                  onChange={(e) => setFormData({ ...formData, university_graduated: e.target.value })}
                />
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-gray-900">Account security</h3>
                  <p className="text-sm text-gray-600">Leave blank to keep the current password.</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password">New password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    minLength={6}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm_password">Confirm new password</Label>
                  <Input
                    id="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={formData.confirm_password}
                    onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                    minLength={6}
                  />
                </div>
              </div>
            </div>

            <fieldset className="rounded-xl border p-4 sm:p-5">
              <legend className="sr-only">Available days</legend>
              <div className="mb-4 flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-gray-900">Available days *</h3>
                  <p className="text-sm text-gray-600">Select at least one day.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {Object.keys(availableDays).map((day) => (
                  <div key={day} className="flex min-h-10 items-center gap-2">
                    <Checkbox
                      id={`edit-day-${day}`}
                      checked={availableDays[day]}
                      onCheckedChange={() => handleDayChange(day)}
                    />
                    <Label
                      htmlFor={`edit-day-${day}`}
                      className="cursor-pointer text-sm font-normal capitalize"
                    >
                      {day}
                    </Label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="rounded-xl border p-4 sm:p-5">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900">About the doctor</h3>
              <p className="mt-1 text-sm text-gray-600">Share a short professional introduction.</p>
            </div>
            <Label htmlFor="about" className="sr-only">About the doctor</Label>
            <Textarea
              id="about"
              placeholder="Describe the doctor's background and expertise..."
              rows={4}
              value={formData.about}
              onChange={(e) => setFormData({ ...formData, about: e.target.value })}
            />
          </section>

          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating doctor...
                </>
              ) : (
                "Save doctor details"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
