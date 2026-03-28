import React from "react";
import { Send, LogOut } from "lucide-react";
import DocumentUpload from "./DocumentUpload";
import GroupsSection from "./GroupsSection";
import UsersTable from "./UsersTable";

const Dashboard = ({
  user,
  users,
  groups,
  uploadedFiles,
  selectedGroupId,
  searchQuery,
  onLogout,
  onFileUpload,
  onRemoveFile,
  onSelectGroup,
  onSendDocuments,
  onToggleUser,
  onToggleSelectAll,
  onEditUser,
  onSaveEdit,
  onCancelEdit,
  onDeleteUser,
  onDeleteSelected,
  onAddToGroup,
  onCreateGroup,
  onDeleteGroup,
  onNavigateToGroup,
  onNavigateToAddUser,
  onSearchChange,
  editingUser,
  editData,
  setEditData,
  showGroupModal,
  setShowGroupModal,
  showAddToGroupModal,
  setShowAddToGroupModal,
  newGroup,
  setNewGroup,
  loading,
}) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Send className="text-indigo-600 mr-2" size={28} />
              <div>
                <h1 className="text-xl font-bold text-gray-800">IGroupVest</h1>
                {user && <p className="text-xs text-gray-600">{user.name}</p>}
              </div>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center text-gray-700 hover:text-indigo-600 transition"
            >
              <LogOut size={20} className="mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DocumentUpload
          uploadedFiles={uploadedFiles}
          selectedGroupId={selectedGroupId}
          groups={groups}
          users={users}
          onFileUpload={onFileUpload}
          onRemoveFile={onRemoveFile}
          onSelectGroup={onSelectGroup}
          onSendDocuments={onSendDocuments}
          loading={loading}
        />

        <GroupsSection
          groups={groups}
          onCreateGroup={() => setShowGroupModal(true)}
          onDeleteGroup={onDeleteGroup}
          onViewDetails={onNavigateToGroup}
          loading={loading}
        />

        <UsersTable
          users={users}
          searchQuery={searchQuery}
          editingUser={editingUser}
          editData={editData}
          onSearchChange={onSearchChange}
          onToggleUser={onToggleUser}
          onToggleSelectAll={onToggleSelectAll}
          onEditUser={onEditUser}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          onDeleteUser={onDeleteUser}
          onDeleteSelected={onDeleteSelected}
          onAddToGroup={() => setShowAddToGroupModal(true)}
          onAddUser={onNavigateToAddUser}
          setEditData={setEditData}
          loading={loading}
        />
      </div>

      {/* Create Group Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Create New Group
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Group Name
                </label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, name: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 outline-none"
                  placeholder="Enter group name"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, description: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 outline-none"
                  placeholder="Enter group description"
                  rows="3"
                  disabled={loading}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={onCreateGroup}
                  disabled={loading}
                  className="flex-1 bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create Group"}
                </button>
                <button
                  onClick={() => {
                    setShowGroupModal(false);
                    setNewGroup({ name: "", description: "" });
                  }}
                  disabled={loading}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add to Group Modal */}
      {showAddToGroupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Add {users.filter((u) => u.selected).length} User(s) to Group
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {groups.length === 0 ? (
                <p className="text-gray-600 text-center py-4">
                  No groups available. Create a group first.
                </p>
              ) : (
                groups.map((group) => (
                  <button
                    key={group.id}
                    onClick={() => onAddToGroup(group.id)}
                    disabled={loading}
                    className="w-full text-left p-4 border rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    <div className="font-semibold">{group.name}</div>
                    {group.description && (
                      <div className="text-sm text-gray-600">
                        {group.description}
                      </div>
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      {group.member_count || 0} members
                    </div>
                  </button>
                ))
              )}
            </div>
            <button
              onClick={() => setShowAddToGroupModal(false)}
              disabled={loading}
              className="w-full mt-4 bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
