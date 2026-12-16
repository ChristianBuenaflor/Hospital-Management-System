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
import { toast } from "sonner";
import API_BASE_URL from "@/utils/api";

import type { Patient } from "@/types/types";
interface EditPatientModalProps {
  patient: Patient | null;
  isOpen: boolean;
  onClose: () => void;
  onPatientUpdated: () => void;
}

interface EditPatientFormData {
  full_name: string;
  email: string;
  phone_number: string;
  address: string;
  age: string;
  gender: string;
  password: string;
  confirm_password: string;
}

export function EditPatientModal({
  patient,
  isOpen,
  onClose,
  onPatientUpdated,
}: EditPatientModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<EditPatientFormData>({
    full_name: "",
    email: "",
    phone_number: "",
    address: "",
    age: "",
    gender: "",
    password: "",
    confirm_password: "",
  });

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  const genderOptions = [
    { value: "Male", label: "Male" },
    { value: "Female", label: "Female" },
    { value: "Other", label: "Other" },
  ];

  // Initialize form with patient data when modal opens
  useEffect(() => {
    if (patient && isOpen) {
      setFormData({
        full_name: patient.full_name || "",
        email: patient.email || "",
        phone_number: patient.phone_number || "",
        address: patient.address || "",
        age: patient.age?.toString() || "",
        gender: patient.gender || "",
        password: "",
        confirm_password: "",
      });

      // Set image preview if exists
      if (patient.profile_img) {
        setImagePreview(patient.profile_img);
      } else {
        setImagePreview("");
      }
      setProfileImage(null);
    }
  }, [patient, isOpen]);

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
      patient?.profile_img ? `${API_BASE_URL}/${patient.profile_img}` : "",
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!patient) return;

      // Validate required fields
      if (!formData.full_name || !formData.email) {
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

      // Create form data for file upload
      const submitData = new FormData();
      submitData.append("full_name", formData.full_name);
      submitData.append("email", formData.email);

      if (formData.phone_number) {
        submitData.append("phone_number", formData.phone_number);
      }
      if (formData.address) {
        submitData.append("address", formData.address);
      }
      if (formData.age) {
        submitData.append("age", formData.age);
      }
      if (formData.gender) {
        submitData.append("gender", formData.gender);
      }

      if (formData.password) {
        submitData.append("password", formData.password);
        submitData.append("password_confirmation", formData.confirm_password);
      }

      if (profileImage) {
        submitData.append("profile_img", profileImage);
      }

      const response = await fetch(
        `${API_BASE_URL}/updatepatient/${patient.id}`,
        {
          method: "POST",
          body: submitData,
        },
      );

      const result = await response.json();

      if (result.isSuccess) {
        toast.success("Patient updated successfully!");
        onPatientUpdated();
        onClose();
      } else {
        toast.error(result.message || "Failed to update patient");
      }
    } catch (error) {
      console.error("Error updating patient:", error);
      toast.error("Failed to update patient");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl max-h-[90vh] overflow-y-auto w-full">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">Edit Patient</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Upload Picture */}
          <div className="mb-6">
            <Label>Profile Picture</Label>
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
            {/* Full Name */}
            <div>
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                placeholder="Enter patient's full name"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
                required
              />
            </div>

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
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Phone Number */}
            <div>
              <Label htmlFor="phone_number">Phone Number</Label>
              <Input
                id="phone_number"
                type="tel"
                placeholder="Enter phone number"
                value={formData.phone_number}
                onChange={(e) =>
                  setFormData({ ...formData, phone_number: e.target.value })
                }
              />
            </div>

            {/* Age */}
            <div>
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                placeholder="Enter age"
                value={formData.age}
                onChange={(e) =>
                  setFormData({ ...formData, age: e.target.value })
                }
                min="0"
                max="150"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Gender */}
            <div>
              <Label htmlFor="gender">Gender</Label>
              <Select
                key={formData.gender}
                value={formData.gender}
                onValueChange={(value) =>
                  setFormData({ ...formData, gender: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map((gender) => (
                    <SelectItem key={gender.value} value={gender.value}>
                      {gender.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

          {/* Address */}
          <div className="mb-6">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              placeholder="Enter full address"
              rows={3}
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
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
              {loading ? "Updating Patient..." : "Update Patient"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
