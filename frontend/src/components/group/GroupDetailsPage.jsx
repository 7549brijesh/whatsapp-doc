import React from "react";
import { Trash2 } from "lucide-react";

const GroupDetailsPage = ({
  group,
  members,
  onBack,
  onRemoveMember,
  loading,
}) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <button
                onClick={onBack}
                className="text-gray-700 hover:text-indigo-600 transition mr-4"
              >
                ← Back
              </button>
              <h1 className="text-xl font-bold text-gray-800">
                {group?.name || "Group Details"}
              </h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {group?.name || "Group"}
            </h2>
            {group?.description && (
              <p className="text-gray-600">{group.description}</p>
            )}
            <p className="text-sm text-gray-500 mt-2">
              {members.length} members
            </p>
          </div>

          <h3 className="text-lg font-semibold mb-4">Members</h3>
          {members.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              No members in this group yet
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <div className="font-medium">{member.name}</div>
                    <div className="text-sm text-gray-600">
                      {member.whatsapp}
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveMember(member.id)}
                    disabled={loading}
                    className="text-red-600 hover:text-red-800 disabled:opacity-50"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupDetailsPage;
