import { API_BASE_URL } from "./constants";
// import { apiCall } from "../utils/api";

export const apiCall = async (endpoint, options = {}, token = null) => {
  try {
    const headers = {
      ...options.headers,
    };

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    return data;
  } catch (error) {
    throw error;
  }
};

export const authAPI = {
  login: (credentials) =>
    apiCall("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  register: (userData) =>
    apiCall("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  sendOTP: (email) =>
    apiCall("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (resetData) =>
    apiCall("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(resetData),
    }),
};

export const contactsAPI = {
  getAll: (token) => apiCall("/contacts", { method: "GET" }, token),

  create: (contactData, token) =>
    apiCall(
      "/contacts",
      {
        method: "POST",
        body: JSON.stringify(contactData),
      },
      token,
    ),

  update: (id, contactData, token) =>
    apiCall(
      `/contacts/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(contactData),
      },
      token,
    ),

  delete: (id, token) =>
    apiCall(`/contacts/${id}`, { method: "DELETE" }, token),
};

export const groupsAPI = {
  getAll: (token) => apiCall("/groups", { method: "GET" }, token),

  create: (groupData, token) =>
    apiCall(
      "/groups",
      {
        method: "POST",
        body: JSON.stringify(groupData),
      },
      token,
    ),

  delete: (id, token) => apiCall(`/groups/${id}`, { method: "DELETE" }, token),

  getMembers: (id, token) =>
    apiCall(`/groups/${id}/members`, { method: "GET" }, token),

  addMembers: (id, contactIds, token) =>
    apiCall(
      `/groups/${id}/members`,
      {
        method: "POST",
        body: JSON.stringify({ contactIds }),
      },
      token,
    ),

  removeMember: (groupId, memberId, token) =>
    apiCall(
      `/groups/${groupId}/members/${memberId}`,
      { method: "DELETE" },
      token,
    ),
};

export const documentsAPI = {
  send: (formData, token) => {
    return fetch(`${API_BASE_URL}/send-document`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send document");
      }
      return data;
    });
  },
};
