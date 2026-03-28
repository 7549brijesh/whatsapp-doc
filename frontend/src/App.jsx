import React, { useState, useEffect } from "react";
import LoginPage from "./components/auth/LoginPage";
import RegisterPage from "./components/auth/RegisterPage";
import ResetPasswordPage from "./components/auth/ResetPasswordPage";
import Dashboard from "./components/dashboard/Dashboard";
import AddUserPage from "./components/user/AddUserPage";
import GroupDetailsPage from "./components/group/GroupDetailsPage";
import Notification from "./components/common/Notification";
import { authAPI, contactsAPI, groupsAPI, documentsAPI } from "./utils/api";
import { PAGES } from "./utils/constants";
import { useAuth } from "./hooks/useAuth";

const App = () => {
  const { token, user, isLoggedIn, login, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState(PAGES.LOGIN);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Data states
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [groupMembers, setGroupMembers] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [editData, setEditData] = useState({ name: "", whatsapp: "" });
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showAddToGroupModal, setShowAddToGroupModal] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: "", description: "" });

  useEffect(() => {
    if (isLoggedIn) {
      setCurrentPage(PAGES.DASHBOARD);
      loadInitialData();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (currentPage === PAGES.GROUP_DETAILS && selectedGroupId) {
      loadGroupMembers();
    }
  }, [currentPage, selectedGroupId]);

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [contactsData, groupsData] = await Promise.all([
        contactsAPI.getAll(token),
        groupsAPI.getAll(token),
      ]);
      setUsers(contactsData.contacts.map((c) => ({ ...c, selected: false })));
      setGroups(groupsData.groups || []);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadGroupMembers = async () => {
    try {
      const data = await groupsAPI.getMembers(selectedGroupId, token);
      setGroupMembers(data.members || []);
    } catch (error) {
      console.error("Error loading group members:", error);
    }
  };

  const handleLogin = async (loginData) => {
    if (!loginData.email || !loginData.password) {
      showNotification("Please fill all fields", "error");
      return;
    }

    try {
      setLoading(true);
      const data = await authAPI.login(loginData);
      login(data.token, data.user);
      showNotification("Login successful!");
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (registerData) => {
    if (!registerData.name || !registerData.email || !registerData.password) {
      showNotification("Please fill all fields", "error");
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      showNotification("Passwords do not match!", "error");
      return;
    }

    try {
      setLoading(true);
      await authAPI.register({
        name: registerData.name,
        email: registerData.email,
        password: registerData.password,
      });
      showNotification("Registration successful! Please login.");
      setCurrentPage(PAGES.LOGIN);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async (email) => {
    if (!email) {
      showNotification("Please enter your email", "error");
      return;
    }

    try {
      setLoading(true);
      await authAPI.sendOTP(email);
      setOtpSent(true);
      showNotification("OTP sent to your email!");
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (resetData) => {
    if (!resetData.otp || !resetData.newPassword) {
      showNotification("Please fill all fields", "error");
      return;
    }

    try {
      setLoading(true);
      await authAPI.resetPassword(resetData);
      showNotification("Password reset successful!");
      setCurrentPage(PAGES.LOGIN);
      setOtpSent(false);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setCurrentPage(PAGES.LOGIN);
    setUsers([]);
    setGroups([]);
    setGroupMembers([]);
    showNotification("Logged out successfully!");
  };

  const handleAddUser = async (newUser) => {
    if (!newUser.name || !newUser.whatsapp) {
      showNotification("Please fill all fields", "error");
      return;
    }

    try {
      setLoading(true);
      await contactsAPI.create(newUser, token);
      showNotification("User added successfully!");
      setCurrentPage(PAGES.DASHBOARD);
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const toggleUserSelection = (id) => {
    setUsers(
      users.map((user) =>
        user.id === id ? { ...user, selected: !user.selected } : user,
      ),
    );
  };

  const toggleSelectAll = () => {
    const allSelected = users.every((u) => u.selected);
    setUsers(users.map((u) => ({ ...u, selected: !allSelected })));
  };

  const handleEditUser = (user) => {
    setEditingUser(user.id);
    setEditData({ name: user.name, whatsapp: user.whatsapp });
  };

  const handleSaveEdit = async () => {
    if (!editData.name || !editData.whatsapp) {
      showNotification("Please fill all fields", "error");
      return;
    }

    try {
      setLoading(true);
      await contactsAPI.update(editingUser, editData, token);
      showNotification("Contact updated successfully!");
      setEditingUser(null);
      setEditData({ name: "", whatsapp: "" });
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingUser(null);
    setEditData({ name: "", whatsapp: "" });
  };

  const handleDeleteUser = async (id) => {
    if (!confirm("Are you sure you want to delete this contact?")) {
      return;
    }

    try {
      setLoading(true);
      await contactsAPI.delete(id, token);
      showNotification("Contact deleted successfully!");
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSelected = async () => {
    const selectedUsers = users.filter((u) => u.selected);

    if (selectedUsers.length === 0) {
      showNotification("Please select at least one contact to delete", "error");
      return;
    }

    if (
      !confirm(
        `Are you sure you want to delete ${selectedUsers.length} contact(s)?`,
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      for (const user of selectedUsers) {
        await contactsAPI.delete(user.id, token);
      }
      showNotification(
        `${selectedUsers.length} contact(s) deleted successfully!`,
      );
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(
      (file) =>
        file.type === "application/pdf" || file.type.includes("document"),
    );

    if (validFiles.length !== files.length) {
      showNotification(
        "Some files were skipped. Only PDF/DOC allowed",
        "error",
      );
    }

    if (validFiles.length > 0) {
      setUploadedFiles([...uploadedFiles, ...validFiles]);
      showNotification(`${validFiles.length} file(s) uploaded successfully!`);
    }
  };

  const removeFile = (index) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  const handleSendDocuments = async () => {
    const selected = users.filter((u) => u.selected);

    if (uploadedFiles.length === 0) {
      showNotification("Please upload at least one document", "error");
      return;
    }

    if (selected.length === 0 && !selectedGroupId) {
      showNotification("Please select users or a group", "error");
      return;
    }

    try {
      setLoading(true);

      for (const file of uploadedFiles) {
        const formData = new FormData();
        formData.append("document", file);

        if (selectedGroupId) {
          formData.append("groupId", selectedGroupId);
        } else {
          formData.append(
            "contactIds",
            JSON.stringify(selected.map((u) => u.id)),
          );
        }

        await documentsAPI.send(formData, token);
      }

      const target = selectedGroupId
        ? groups.find((g) => g.id === selectedGroupId)?.name
        : `${selected.length} user(s)`;

      showNotification(
        `${uploadedFiles.length} document(s) sent to ${target} successfully!`,
      );
      setUploadedFiles([]);
      setUsers(users.map((u) => ({ ...u, selected: false })));
      setSelectedGroupId(null);

      const fileInput = document.getElementById("fileUpload");
      if (fileInput) fileInput.value = "";
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroup.name) {
      showNotification("Group name is required", "error");
      return;
    }

    try {
      setLoading(true);
      await groupsAPI.create(newGroup, token);
      showNotification("Group created successfully!");
      setShowGroupModal(false);
      setNewGroup({ name: "", description: "" });
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToGroup = async (groupId) => {
    const selected = users.filter((u) => u.selected);

    if (selected.length === 0) {
      showNotification("Please select users to add", "error");
      return;
    }

    try {
      setLoading(true);
      await groupsAPI.addMembers(
        groupId,
        selected.map((u) => u.id),
        token,
      );
      showNotification(`${selected.length} user(s) added to group!`);
      setShowAddToGroupModal(false);
      setUsers(users.map((u) => ({ ...u, selected: false })));
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!confirm("Are you sure you want to delete this group?")) {
      return;
    }

    try {
      setLoading(true);
      await groupsAPI.delete(groupId, token);
      showNotification("Group deleted successfully!");
      await loadInitialData();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm("Remove this member from group?")) return;

    try {
      setLoading(true);
      await groupsAPI.removeMember(selectedGroupId, memberId, token);
      showNotification("Member removed successfully!");
      await loadGroupMembers();
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleNavigateToGroup = (groupId) => {
    setSelectedGroupId(groupId);
    setCurrentPage(PAGES.GROUP_DETAILS);
  };

  return (
    <>
      <Notification notification={notification} />

      {currentPage === PAGES.LOGIN && (
        <LoginPage
          onLogin={handleLogin}
          onNavigate={setCurrentPage}
          loading={loading}
        />
      )}

      {currentPage === PAGES.REGISTER && (
        <RegisterPage
          onRegister={handleRegister}
          onNavigate={setCurrentPage}
          loading={loading}
        />
      )}

      {currentPage === PAGES.RESET_PASSWORD && (
        <ResetPasswordPage
          onSendOTP={handleSendOTP}
          onReset={handleResetPassword}
          onNavigate={setCurrentPage}
          loading={loading}
          otpSent={otpSent}
          setOtpSent={setOtpSent}
        />
      )}

      {currentPage === PAGES.DASHBOARD && (
        <Dashboard
          user={user}
          users={users}
          groups={groups}
          uploadedFiles={uploadedFiles}
          selectedGroupId={selectedGroupId}
          searchQuery={searchQuery}
          onLogout={handleLogout}
          onFileUpload={handleFileUpload}
          onRemoveFile={removeFile}
          onSelectGroup={setSelectedGroupId}
          onSendDocuments={handleSendDocuments}
          onToggleUser={toggleUserSelection}
          onToggleSelectAll={toggleSelectAll}
          onEditUser={handleEditUser}
          onSaveEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteUser={handleDeleteUser}
          onDeleteSelected={handleDeleteSelected}
          onAddToGroup={handleAddToGroup}
          onCreateGroup={handleCreateGroup}
          onDeleteGroup={handleDeleteGroup}
          onNavigateToGroup={handleNavigateToGroup}
          onNavigateToAddUser={() => setCurrentPage(PAGES.ADD_USER)}
          onSearchChange={setSearchQuery}
          editingUser={editingUser}
          editData={editData}
          setEditData={setEditData}
          showGroupModal={showGroupModal}
          setShowGroupModal={setShowGroupModal}
          showAddToGroupModal={showAddToGroupModal}
          setShowAddToGroupModal={setShowAddToGroupModal}
          newGroup={newGroup}
          setNewGroup={setNewGroup}
          loading={loading}
        />
      )}

      {currentPage === PAGES.ADD_USER && (
        <AddUserPage
          onAdd={handleAddUser}
          onNavigate={setCurrentPage}
          loading={loading}
        />
      )}

      {currentPage === PAGES.GROUP_DETAILS && (
        <GroupDetailsPage
          group={groups.find((g) => g.id === selectedGroupId)}
          members={groupMembers}
          onBack={() => setCurrentPage(PAGES.DASHBOARD)}
          onRemoveMember={handleRemoveMember}
          loading={loading}
        />
      )}
    </>
  );
};

export default App;
