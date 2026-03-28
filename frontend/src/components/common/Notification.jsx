import React from "react";
import { CheckCircle } from "lucide-react";

const Notification = ({ notification }) => {
  if (!notification) return null;

  return (
    <>
      <div
        className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
          notification.type === "success" ? "bg-green-500" : "bg-red-500"
        } text-white animate-slide-in`}
      >
        <CheckCircle size={24} />
        <span className="font-medium">{notification.message}</span>
      </div>

      <style>{`
        @keyframes slide-in {
          from {
            transform: translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </>
  );
};

export default Notification;
