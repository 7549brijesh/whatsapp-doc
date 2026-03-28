import React, { useState, useEffect } from 'react';
import { Upload, Send, UserPlus, LogOut, Eye, EyeOff, CheckCircle, X, Trash2, FileText } from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

const App = () => {
  const [currentPage, setCurrentPage] = useState('login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [currentUser, setCurrentUser] = useState(null);

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [resetData, setResetData] = useState({ email: '', otp: '', newPassword: '' });
  const [newUser, setNewUser] = useState({ name: '', whatsapp: '' });
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [editData, setEditData] = useState({ name: '', whatsapp: '' });
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', description: '' });
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [showAddToGroupModal, setShowAddToGroupModal] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);

  // Check if user is already logged in
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setCurrentUser(JSON.parse(storedUser));
      setIsLoggedIn(true);
      setCurrentPage('dashboard');

      // Load both contacts and groups on initial load
      const loadInitialData = async () => {
        try {
          setLoading(true);
          await Promise.all([
            loadContacts(storedToken),
            loadGroups(storedToken)
          ]);
        } catch (error) {
          console.error('Error loading initial data:', error);
        } finally {
          setLoading(false);
        }
      };

      loadInitialData();
    }
  }, []);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // API call helper
  const apiCall = async (endpoint, options = {}) => {
    try {
      const headers = {
        ...options.headers,
      };

      // Add Content-Type only if body is not FormData
      if (!(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
      }

      // Add token if available
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      return data;
    } catch (error) {
      throw error;
    }
  };

  // Load contacts from backend
  const loadContacts = async (authToken = token) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/contacts`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.contacts.map(c => ({
          id: c.id,
          name: c.name,
          whatsapp: c.whatsapp,
          selected: false
        })));
      }
    } catch (error) {
      console.error('Error loading contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load groups from backend
  const loadGroups = async (authToken = token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/groups`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setGroups(data.groups || []);
        console.log('Groups loaded:', data.groups);
      } else {
        console.error('Failed to load groups:', response.status);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const handleLogin = async () => {
    if (!loginData.email || !loginData.password) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    try {
      setLoading(true);
      const data = await apiCall('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginData)
      });

      setToken(data.token);
      setCurrentUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      setIsLoggedIn(true);
      setCurrentPage('dashboard');
      showNotification('Login successful!');

      // Load contacts and groups
      await loadContacts(data.token);
      await loadGroups(data.token);

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!registerData.name || !registerData.email || !registerData.password) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      showNotification('Passwords do not match!', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiCall('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: registerData.name,
          email: registerData.email,
          password: registerData.password
        })
      });

      showNotification('Registration successful! Please login.');
      setCurrentPage('login');
      setRegisterData({ name: '', email: '', password: '', confirmPassword: '' });

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    if (!resetData.email) {
      showNotification('Please enter your email', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiCall('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: resetData.email })
      });

      setOtpSent(true);
      showNotification('OTP sent to your email!');

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetData.otp || !resetData.newPassword) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiCall('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: resetData.email,
          otp: resetData.otp,
          newPassword: resetData.newPassword
        })
      });

      showNotification('Password reset successful!');
      setCurrentPage('login');
      setOtpSent(false);
      setResetData({ email: '', otp: '', newPassword: '' });

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleUserSelection = (id) => {
    setUsers(users.map(user =>
      user.id === id ? { ...user, selected: !user.selected } : user
    ));
  };

  const toggleSelectAll = () => {
    const allSelected = users.every(u => u.selected);
    setUsers(users.map(u => ({ ...u, selected: !allSelected })));
  };

  const handleEditUser = (user) => {
    setEditingUser(user.id);
    setEditData({ name: user.name, whatsapp: user.whatsapp });
  };

  const handleSaveEdit = async () => {
    if (!editData.name || !editData.whatsapp) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/contacts/${editingUser}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update contact');
      }

      showNotification('Contact updated successfully!');
      setEditingUser(null);
      setEditData({ name: '', whatsapp: '' });
      await loadContacts();

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingUser(null);
    setEditData({ name: '', whatsapp: '' });
  };

  const handleDeleteSelected = async () => {
    const selectedUsers = users.filter(u => u.selected);

    if (selectedUsers.length === 0) {
      showNotification('Please select at least one contact to delete', 'error');
      return;
    }

    if (!confirm(`Are you sure you want to delete ${selectedUsers.length} contact(s)?`)) {
      return;
    }

    try {
      setLoading(true);

      for (const user of selectedUsers) {
        await fetch(`${API_BASE_URL}/contacts/${user.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      }

      showNotification(`${selectedUsers.length} contact(s) deleted successfully!`);
      await loadContacts();

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.whatsapp.includes(searchQuery)
  );

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file =>
      file.type === 'application/pdf' || file.type.includes('document')
    );

    if (validFiles.length !== files.length) {
      showNotification('Some files were skipped. Only PDF/DOC allowed', 'error');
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
    const selected = users.filter(u => u.selected);

    if (uploadedFiles.length === 0) {
      showNotification('Please upload at least one document', 'error');
      return;
    }

    if (selected.length === 0 && !selectedGroupId) {
      showNotification('Please select users or a group', 'error');
      return;
    }

    try {
      setLoading(true);

      for (const file of uploadedFiles) {
        const formData = new FormData();
        formData.append('document', file);

        if (selectedGroupId) {
          formData.append('groupId', selectedGroupId);
        } else {
          formData.append('contactIds', JSON.stringify(selected.map(u => u.id)));
        }

        const response = await fetch(`${API_BASE_URL}/send-document`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to send document');
        }
      }

      const target = selectedGroupId
        ? groups.find(g => g.id === selectedGroupId)?.name
        : `${selected.length} user(s)`;

      showNotification(`${uploadedFiles.length} document(s) sent to ${target} successfully!`);
      setUploadedFiles([]);
      setUsers(users.map(u => ({ ...u, selected: false })));
      setSelectedGroupId(null);

      const fileInput = document.getElementById('fileUpload');
      if (fileInput) fileInput.value = '';

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    if (!newUser.name || !newUser.whatsapp) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newUser.name,
          whatsapp: newUser.whatsapp
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add contact');
      }

      showNotification('User added successfully!');
      setNewUser({ name: '', whatsapp: '' });
      setCurrentPage('dashboard');

      // Reload contacts
      await loadContacts();

    } catch (error) {
      showNotification(error.message, 'error');
      console.error('Add user error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return;
    }

    try {
      setLoading(true);
      await apiCall(`/contacts/${id}`, {
        method: 'DELETE'
      });

      showNotification('Contact deleted successfully!');
      await loadContacts();

    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Load group members when viewing group details
  React.useEffect(() => {
    const loadGroupMembers = async () => {
      if (currentPage !== 'groupDetails' || !selectedGroupId) {
        setGroupMembers([]);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/groups/${selectedGroupId}/members`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setGroupMembers(data.members || []);
          console.log('Group members loaded:', data.members);
        }
      } catch (error) {
        console.error('Error loading group members:', error);
      }
    };
    loadGroupMembers();
  }, [currentPage, selectedGroupId, token]);

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member from group?')) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/groups/${selectedGroupId}/members/${memberId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }

      showNotification('Member removed successfully!');
      setGroupMembers(groupMembers.filter(m => m.id !== memberId));
    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };
    setIsLoggedIn(false);
    setToken('');
    setCurrentUser(null);
    setUsers([]);
    setGroups([]);
    setGroupMembers([]);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentPage('login');
    showNotification('Logged out successfully!');
  };

  // Group Management Functions
  const handleCreateGroup = async () => {
    if (!newGroup.name) {
      showNotification('Group name is required', 'error');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/groups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newGroup.name,
          description: newGroup.description
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create group');
      }

      showNotification('Group created successfully!');
      setShowGroupModal(false);
      setNewGroup({ name: '', description: '' });
      await loadGroups();

    } catch (error) {
      showNotification(error.message, 'error');
      console.error('Create group error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToGroup = async (groupId) => {
    const selected = users.filter(u => u.selected);

    if (selected.length === 0) {
      showNotification('Please select users to add', 'error');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/groups/${groupId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          contactIds: selected.map(u => u.id)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add members');
      }

      showNotification(`${selected.length} user(s) added to group!`);
      setShowAddToGroupModal(false);
      setUsers(users.map(u => ({ ...u, selected: false })));
      await loadGroups();

    } catch (error) {
      showNotification(error.message, 'error');
      console.error('Add to group error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!confirm('Are you sure you want to delete this group?')) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/groups/${groupId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete group');
      }

      showNotification('Group deleted successfully!');
      await loadGroups();

    } catch (error) {
      showNotification(error.message, 'error');
      console.error('Delete group error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (currentPage === 'login') {
    return (
      <div className="relative">
        {notification && (
          <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
            notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white animate-slide-in`}>
            <CheckCircle size={24} />
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
            <div className="text-center mb-8">
              <div className="bg-indigo-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="text-white" size={32} />
              </div>
              <h1 className="text-3xl font-bold text-gray-800">Welcome Back</h1>
              <p className="text-gray-600 mt-2">Sign in to continue</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                    placeholder="Enter your password"
                    value={loginData.password}
                    onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                    onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-gray-500"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </div>

            <div className="mt-6 text-center space-y-3">
              <button
                onClick={() => setCurrentPage('reset')}
                className="text-indigo-600 hover:underline text-sm"
              >
                Forgot Password?
              </button>
              <div className="text-gray-600 text-sm">
                Don't have an account?{' '}
                <button
                  onClick={() => setCurrentPage('register')}
                  className="text-indigo-600 hover:underline font-semibold"
                >
                  Sign Up
                </button>
              </div>
            </div>
          </div>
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
      </div>
    );
  }

  if (currentPage === 'register') {
    return (
      <div className="relative">
        {notification && (
          <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
            notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white animate-slide-in`}>
            <CheckCircle size={24} />
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800">Create Account</h1>
              <p className="text-gray-600 mt-2">Join us today</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your name"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({...registerData, name: e.target.value})}
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition"
                  placeholder="Create a password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition"
                  placeholder="Confirm your password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                  disabled={loading}
                />
              </div>

              <button
                onClick={handleRegister}
                disabled={loading}
                className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>

            <div className="mt-6 text-center">
              <span className="text-gray-600 text-sm">
                Already have an account?{' '}
                <button
                  onClick={() => setCurrentPage('login')}
                  className="text-teal-600 hover:underline font-semibold"
                >
                  Sign In
                </button>
              </span>
            </div>
          </div>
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
      </div>
    );
  }

  if (currentPage === 'reset') {
    return (
      <div className="relative">
        {notification && (
          <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
            notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white animate-slide-in`}>
            <CheckCircle size={24} />
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800">Reset Password</h1>
              <p className="text-gray-600 mt-2">We'll send you an OTP</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your email"
                  value={resetData.email}
                  onChange={(e) => setResetData({...resetData, email: e.target.value})}
                  disabled={loading || otpSent}
                />
              </div>

              {!otpSent ? (
                <button
                  onClick={handleSendOTP}
                  disabled={loading}
                  className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Sending OTP...' : 'Send OTP'}
                </button>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">OTP Code</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                      placeholder="Enter OTP"
                      value={resetData.otp}
                      onChange={(e) => setResetData({...resetData, otp: e.target.value})}
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                    <input
                      type="password"
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                      placeholder="Enter new password"
                      value={resetData.newPassword}
                      onChange={(e) => setResetData({...resetData, newPassword: e.target.value})}
                      disabled={loading}
                    />
                  </div>

                  <button
                    onClick={handleResetPassword}
                    disabled={loading}
                    className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Resetting...' : 'Reset Password'}
                  </button>
                </>
              )}
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setCurrentPage('login');
                  setOtpSent(false);
                }}
                className="text-purple-600 hover:underline text-sm"
              >
                Back to Login
              </button>
            </div>
          </div>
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
      </div>
    );
  }

  if (currentPage === 'groupDetails') {
    const group = groups.find(g => g.id === selectedGroupId);

    return (
      <div className="relative">
        {notification && (
          <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
            notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white animate-slide-in`}>
            <CheckCircle size={24} />
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        <div className="min-h-screen bg-gray-50">
          <nav className="bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <button
                    onClick={() => {
                      setCurrentPage('dashboard');
                      setGroupMembers([]);
                    }}
                    className="text-gray-700 hover:text-indigo-600 transition mr-4"
                  >
                    ← Back
                  </button>
                  <h1 className="text-xl font-bold text-gray-800">{group?.name || 'Group Details'}</h1>
                </div>
              </div>
            </div>
          </nav>

          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">{group?.name || 'Group'}</h2>
                {group?.description && (
                  <p className="text-gray-600">{group.description}</p>
                )}
                <p className="text-sm text-gray-500 mt-2">{groupMembers.length} members</p>
              </div>

              <h3 className="text-lg font-semibold mb-4">Members</h3>
              {groupMembers.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  No members in this group yet
                </div>
              ) : (
                <div className="space-y-2">
                  {groupMembers.map(member => (
                    <div key={member.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-sm text-gray-600">{member.whatsapp}</div>
                      </div>
                      <button
                        onClick={() => handleRemoveMember(member.id)}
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
      </div>
    );
  }

  if (currentPage === 'addUser') {
    return (
      <div className="relative">
        {notification && (
          <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
            notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white animate-slide-in`}>
            <CheckCircle size={24} />
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        <div className="min-h-screen bg-gray-50">
          <nav className="bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <Send className="text-indigo-600 mr-2" size={28} />
                  <h1 className="text-xl font-bold text-gray-800">Add New User</h1>
                </div>
                <button
                  onClick={() => setCurrentPage('dashboard')}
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
                    onChange={(e) => setNewUser({...newUser, name: e.target.value})}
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
                    onChange={(e) => setNewUser({...newUser, whatsapp: e.target.value})}
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={handleAddUser}
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Adding...' : 'Add User'}
                  </button>
                  <button
                    onClick={() => setCurrentPage('dashboard')}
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
      </div>
    );
  }

  // Dashboard
  return (
    <div className="relative">
      {notification && (
        <div className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${
          notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        } text-white animate-slide-in`}>
          <CheckCircle size={24} />
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <Send className="text-indigo-600 mr-2" size={28} />
                <div>
                  <h1 className="text-xl font-bold text-gray-800">DocSender</h1>
                  {currentUser && (
                    <p className="text-xs text-gray-600">{currentUser.name}</p>
                  )}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center text-gray-700 hover:text-indigo-600 transition"
              >
                <LogOut size={20} className="mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Upload Documents</h2>

            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-500 transition">
                <input
                  type="file"
                  id="fileUpload"
                  className="hidden"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileUpload}
                  disabled={loading}
                  multiple
                />
                <label htmlFor="fileUpload" className="cursor-pointer">
                  <Upload className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-600 mb-2">Click to upload PDF or DOC files (Multiple)</p>
                  {uploadedFiles.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 px-4 py-2 rounded">
                          <span className="text-indigo-600 font-semibold text-sm">
                            {index + 1}. {file.name}
                          </span>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              removeFile(index);
                            }}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </label>
              </div>

              {/* Group Selection */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Send to Group (Optional)
                </label>
                <select
                  value={selectedGroupId || ''}
                  onChange={(e) => setSelectedGroupId(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                  disabled={loading}
                >
                  <option value="">Select a group or choose individual users below</option>
                  {groups.map(group => (
                    <option key={group.id} value={group.id}>
                      {group.name} ({group.member_count} members)
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleSendDocuments}
                disabled={loading || uploadedFiles.length === 0 || (users.filter(u => u.selected).length === 0 && !selectedGroupId)}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={20} className="mr-2" />
                {loading ? 'Sending...' : `Send ${uploadedFiles.length} Document(s)`}
              </button>
            </div>
          </div>

          {/* Groups Management Section */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">WhatsApp Groups</h2>
              <button
                onClick={() => setShowGroupModal(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition flex items-center"
              >
                <svg className="mr-2" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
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
                {groups.map(group => (
                  <div key={group.id} className="border rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg">{group.name}</h3>
                      <button
                        onClick={() => handleDeleteGroup(group.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    {group.description && (
                      <p className="text-gray-600 text-sm mb-2">{group.description}</p>
                    )}
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-sm text-gray-500">
                        {group.member_count || 0} members
                      </span>
                      <button
                        onClick={() => {
                          setSelectedGroupId(group.id);
                          setCurrentPage('groupDetails');
                        }}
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

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <h2 className="text-2xl font-bold text-gray-800">
                Users {users.length > 0 && `(${users.length})`}
              </h2>
              <div className="flex gap-2 flex-wrap">
                {users.filter(u => u.selected).length > 0 && (
                  <>
                    <button
                      onClick={() => setShowAddToGroupModal(true)}
                      className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition flex items-center"
                    >
                      <UserPlus size={20} className="mr-2" />
                      Add to Group ({users.filter(u => u.selected).length})
                    </button>
                    <button
                      onClick={handleDeleteSelected}
                      disabled={loading}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition flex items-center disabled:opacity-50"
                    >
                      <Trash2 size={20} className="mr-2" />
                      Delete ({users.filter(u => u.selected).length})
                    </button>
                  </>
                )}
                <button
                  onClick={() => setCurrentPage('addUser')}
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
                    onChange={(e) => setSearchQuery(e.target.value)}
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
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
                  {searchQuery ? 'No contacts found' : 'No contacts yet'}
                </p>
                <p className="text-gray-500 text-sm mt-2">
                  {searchQuery ? 'Try a different search term' : 'Add your first contact to get started'}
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
                          checked={filteredUsers.length > 0 && filteredUsers.every(u => u.selected)}
                          onChange={toggleSelectAll}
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
                            onChange={() => toggleUserSelection(user.id)}
                            className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                            disabled={loading}
                          />
                        </td>
                        <td className="px-4 py-4 text-sm font-medium text-gray-900">
                          {editingUser === user.id ? (
                            <input
                              type="text"
                              value={editData.name}
                              onChange={(e) => setEditData({...editData, name: e.target.value})}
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
                              onChange={(e) => setEditData({...editData, whatsapp: e.target.value})}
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
                                onClick={handleSaveEdit}
                                disabled={loading}
                                className="text-green-600 hover:text-green-800 transition disabled:opacity-50"
                                title="Save"
                              >
                                <CheckCircle size={18} />
                              </button>
                              <button
                                onClick={handleCancelEdit}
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
                                onClick={() => handleEditUser(user)}
                                disabled={loading}
                                className="text-blue-600 hover:text-blue-800 transition disabled:opacity-50"
                                title="Edit contact"
                              >
                                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user.id)}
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
        </div>
      </div>

      {/* Create Group Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Create New Group</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Group Name</label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({...newGroup, name: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 outline-none"
                  placeholder="Enter group name"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description (Optional)</label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({...newGroup, description: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 outline-none"
                  placeholder="Enter group description"
                  rows="3"
                  disabled={loading}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleCreateGroup}
                  disabled={loading}
                  className="flex-1 bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create Group'}
                </button>
                <button
                  onClick={() => {
                    setShowGroupModal(false);
                    setNewGroup({ name: '', description: '' });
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
              Add {users.filter(u => u.selected).length} User(s) to Group
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {groups.length === 0 ? (
                <p className="text-gray-600 text-center py-4">No groups available. Create a group first.</p>
              ) : (
                groups.map(group => (
                  <button
                    key={group.id}
                    onClick={() => handleAddToGroup(group.id)}
                    disabled={loading}
                    className="w-full text-left p-4 border rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    <div className="font-semibold">{group.name}</div>
                    {group.description && (
                      <div className="text-sm text-gray-600">{group.description}</div>
                    )}
                    <div className="text-xs text-gray-500 mt-1">{group.member_count || 0} members</div>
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
    </div>
  );
};

export default App;
