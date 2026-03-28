import React from "react";
import { UserPlus, Trash2, CheckCircle, X, FileText } from "lucide-react";

const UsersTable = ({
  users,
  searchQuery,
  editingUser,
  editData,
  onSearchChange,
  onToggleUser,
  onToggleSelectAll,
  onEditUser,
  onSaveEdit,
  onCancelEdit,
  onDeleteUser,
  onDeleteSelected,
  onAddToGroup,
  onAddUser,
  setEditData,
  loading,
}) => {
  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.whatsapp.includes(searchQuery),
  );

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-gray-800">
          Users {users.length > 0 && `(${users.length})`}
        </h2>
        <div className="flex gap-2 flex-wrap">
          {users.filter((u) => u.selected).length > 0 && (
            <>
              <button
                onClick={onAddToGroup}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition flex items-center"
              >
                <UserPlus size={20} className="mr-2" />
                Add to Group ({users.filter((u) => u.selected).length})
              </button>
              <button
                onClick={onDeleteSelected}
                disabled={loading}
                className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition flex items-center disabled:opacity-50"
              >
                <Trash2 size={20} className="mr-2" />
                Delete ({users.filter((u) => u.selected).length})
              </button>
            </>
          )}
          <button
            onClick={onAddUser}
            className="bg-teal-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-teal-700 transition flex items-center"
          >
            <UserPlus size={20} className="mr-2" />
            Add User
          </button>
        </div>
      </div>

      {users.length > 0 && (
        <div className="mb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name or phone number..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full px-4 py-3 pl-10 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
            />
            <svg
              className="absolute left-3 top-3.5 text-gray-400"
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      )}

      {loading && users.length === 0 ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading contacts...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 text-lg">
            {searchQuery ? "No contacts found" : "No contacts yet"}
          </p>
          <p className="text-gray-500 text-sm mt-2">
            {searchQuery
              ? "Try a different search term"
              : "Add your first contact to get started"}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={
                      filteredUsers.length > 0 &&
                      filteredUsers.every((u) => u.selected)
                    }
                    onChange={onToggleSelectAll}
                    className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                    disabled={loading}
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  WhatsApp Number
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={user.selected}
                      onChange={() => onToggleUser(user.id)}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                      disabled={loading}
                    />
                  </td>
                  <td className="px-4 py-4 text-sm font-medium text-gray-900">
                    {editingUser === user.id ? (
                      <input
                        type="text"
                        value={editData.name}
                        onChange={(e) =>
                          setEditData({ ...editData, name: e.target.value })
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                        disabled={loading}
                      />
                    ) : (
                      user.name
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {editingUser === user.id ? (
                      <input
                        type="tel"
                        value={editData.whatsapp}
                        onChange={(e) =>
                          setEditData({ ...editData, whatsapp: e.target.value })
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                        disabled={loading}
                      />
                    ) : (
                      user.whatsapp
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {editingUser === user.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={onSaveEdit}
                          disabled={loading}
                          className="text-green-600 hover:text-green-800 transition disabled:opacity-50"
                          title="Save"
                        >
                          <CheckCircle size={18} />
                        </button>
                        <button
                          onClick={onCancelEdit}
                          disabled={loading}
                          className="text-gray-600 hover:text-gray-800 transition disabled:opacity-50"
                          title="Cancel"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onEditUser(user)}
                          disabled={loading}
                          className="text-blue-600 hover:text-blue-800 transition disabled:opacity-50"
                          title="Edit contact"
                        >
                          <svg
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => onDeleteUser(user.id)}
                          disabled={loading}
                          className="text-red-600 hover:text-red-800 transition disabled:opacity-50"
                          title="Delete contact"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UsersTable;
