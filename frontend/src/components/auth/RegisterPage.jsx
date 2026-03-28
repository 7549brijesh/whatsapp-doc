import React, { useState } from "react";
import InputField from "../InputField/InputField";

const RegisterPage = ({ onRegister, onNavigate, loading }) => {
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (field) => (e) =>
    setRegisterData((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = () => {
    onRegister(registerData);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Create Account</h1>
          <p className="text-gray-500 mt-2 text-sm">Join us today — it's free</p>
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          <InputField
            label="Full Name"
            type="text"
            name="name"
            value={registerData.name}
            onChange={handleChange("name")}
            placeholder="Enter your full name"
            disabled={loading}
          />

          <InputField
            label="Email"
            type="email"
            name="email"
            value={registerData.email}
            onChange={handleChange("email")}
            placeholder="Enter your email"
            disabled={loading}
          />

          <InputField
            label="Password"
            type="password"
            name="password"
            value={registerData.password}
            onChange={handleChange("password")}
            placeholder="Create a password"
            disabled={loading}
          />

          <InputField
            label="Confirm Password"
            type="password"
            name="confirmPassword"
            value={registerData.confirmPassword}
            onChange={handleChange("confirmPassword")}
            placeholder="Confirm your password"
            disabled={loading}
          />

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <span className="text-gray-500 text-sm">
            Already have an account?{" "}
            <button
              onClick={() => onNavigate("login")}
              disabled={loading}
              className="text-teal-600 hover:underline font-semibold disabled:opacity-50"
            >
              Sign In
            </button>
          </span>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;