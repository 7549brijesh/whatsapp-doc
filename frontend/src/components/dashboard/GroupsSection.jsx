import React from "react";
import { Trash2 } from "lucide-react";

const GroupsSection = ({
  groups,
  onCreateGroup,
  onDeleteGroup,
  onViewDetails,
  loading,
}) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-gray-800">WhatsApp Groups</h2>
        <button
          onClick={onCreateGroup}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition flex items-center"
        >
          <svg
            className="mr-2"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Create Group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600">No groups created yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className="border rounded-lg p-4 hover:shadow-md transition"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg">{group.name}</h3>
                <button
                  onClick={() => onDeleteGroup(group.id)}
                  disabled={loading}
                  className="text-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {group.description && (
                <p className="text-gray-600 text-sm mb-2">
                  {group.description}
                </p>
              )}
              <div className="flex items-center justify-between mt-3">
                <span className="text-sm text-gray-500">
                  {group.member_count || 0} members
                </span>
                <button
                  onClick={() => onViewDetails(group.id)}
                  className="text-indigo-600 text-sm hover:underline"
                >
                  View Details →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GroupsSection;
