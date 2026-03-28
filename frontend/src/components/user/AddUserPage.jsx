import React, { useState } from "react";
import { Send, X } from "lucide-react";

const AddUserPage = ({ onAdd, onNavigate, loading }) => {
  const [newUser, setNewUser] = useState({ name: "", whatsapp: "" });

  const handleSubmit = () => {
    onAdd(newUser);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Send className="text-indigo-600 mr-2" size={28} />
              <h1 className="text-xl font-bold text-gray-800">Add New User</h1>
            </div>
            <button
              onClick={() => onNavigate("dashboard")}
              className="text-gray-700 hover:text-indigo-600 transition"
            >
              <X size={24} />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-md p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Enter user's full name"
                value={newUser.name}
                onChange={(e) =>
                  setNewUser({ ...newUser, name: e.target.value })
                }
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WhatsApp Number
              </label>
              <input
                type="tel"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="+91 98765 43210"
                value={newUser.whatsapp}
                onChange={(e) =>
                  setNewUser({ ...newUser, whatsapp: e.target.value })
                }
                disabled={loading}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Adding..." : "Add User"}
              </button>
              <button
                onClick={() => onNavigate("dashboard")}
                disabled={loading}
                className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-400 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddUserPage;
