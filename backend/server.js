const express = require("express");
const mysql = require("mysql2/promise");
const whatsappService = require("./services/whatsapp");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs").promises;
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

// MariaDB Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "whatsapp_sender",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// File Upload Configuration
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = "./uploads";
    try {
      await fs.access(uploadDir);
    } catch {
      await fs.mkdir(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype =
      allowedTypes.test(file.mimetype) ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error("Only PDF and DOC files are allowed!"));
    }
  },
});

// Email Configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-this";

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid token." });
    }
    req.user = user;
    next();
  });
};

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Initialize WhatsApp when server starts
whatsappService.initialize().catch((err) => {
  console.error("Failed to initialize WhatsApp:", err);
});

// Add this new endpoint after your existing routes:

// ==================== WHATSAPP STATUS ROUTE ====================

app.get("/api/whatsapp/status", (req, res) => {
  const status = whatsappService.getStatus();
  res.json(status);
});

// Send OTP Email
const sendOTPEmail = async (email, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Password Reset OTP",
    html: `
      <h2>Password Reset Request</h2>
      <p>Your OTP for password reset is: <strong>${otp}</strong></p>
      <p>This OTP will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// ==================== AUTH ROUTES ====================

// Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword],
    );

    res.status(201).json({
      message: "User registered successfully",
      userId: result.insertId,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Server error during registration" });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const [users] = await pool.query(
      "SELECT id, name, email, password FROM users WHERE email = ?",
      [email],
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = users[0];
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
});

// ==================== UPDATE GROUPS ROUTES ====================

// Create group (WITHOUT WhatsApp initially - just DB)
app.post("/api/groups", authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Group name is required" });
    }

    // Insert group in database ONLY
    const [result] = await pool.query(
      "INSERT INTO whatsapp_groups (name, description, user_id) VALUES (?, ?, ?)",
      [name, description || null, req.user.id],
    );

    const groupId = result.insertId;

    res.status(201).json({
      message: "Group created successfully",
      group: {
        id: groupId,
        name,
        description,
        whatsappGroupId: null, // Will be created when members are added
      },
    });
  } catch (error) {
    console.error("Create group error:", error);
    res.status(500).json({ error: "Failed to create group" });
  }
});

// Add members to group - THIS creates WhatsApp group
app.post("/api/groups/:id/members", authenticateToken, async (req, res) => {
  try {
    const groupId = req.params.id;
    const { contactIds } = req.body;

    if (!contactIds || contactIds.length === 0) {
      return res.status(400).json({ error: "Contact IDs are required" });
    }

    // Verify group ownership and get details
    const [groups] = await pool.query(
      "SELECT id, name, whatsapp_group_id FROM whatsapp_groups WHERE id = ? AND user_id = ?",
      [groupId, req.user.id],
    );

    if (groups.length === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    const groupName = groups[0].name;
    let whatsappGroupId = groups[0].whatsapp_group_id;

    // Get member phone numbers
    const [contacts] = await pool.query(
      "SELECT id, name, whatsapp FROM contacts WHERE id IN (?) AND user_id = ?",
      [contactIds, req.user.id],
    );

    if (contacts.length === 0) {
      return res.status(400).json({ error: "No valid contacts found" });
    }

    const phones = contacts.map((c) => c.whatsapp);

    // Check if WhatsApp group already exists
    if (!whatsappGroupId) {
      // First time adding members - CREATE WhatsApp group
      try {
        console.log(`📱 Creating NEW WhatsApp group: ${groupName}`);
        const whatsappResult = await whatsappService.createGroup(
          groupName,
          phones,
        );
        whatsappGroupId = whatsappResult.groupId;

        // Store WhatsApp group ID in database
        await pool.query(
          "UPDATE whatsapp_groups SET whatsapp_group_id = ? WHERE id = ?",
          [whatsappGroupId, groupId],
        );

        console.log(`✅ WhatsApp group created: ${whatsappGroupId}`);
      } catch (whatsappError) {
        console.error("WhatsApp group creation failed:", whatsappError.message);
        return res.status(500).json({
          error: "Failed to create WhatsApp group",
          details: whatsappError.message,
        });
      }
    } else {
      // Group exists - ADD members to existing group
      try {
        console.log(
          `📱 Adding members to existing WhatsApp group: ${whatsappGroupId}`,
        );
        await whatsappService.addMembersToGroup(whatsappGroupId, phones);
        console.log(`✅ Members added to WhatsApp group`);
      } catch (whatsappError) {
        console.error("WhatsApp add members failed:", whatsappError.message);
        return res.status(500).json({
          error: "Failed to add members to WhatsApp group",
          details: whatsappError.message,
        });
      }
    }

    // Add members to database
    for (const contactId of contactIds) {
      await pool.query(
        "INSERT IGNORE INTO group_members (group_id, contact_id) VALUES (?, ?)",
        [groupId, contactId],
      );
    }

    res.json({
      message: "Members added successfully",
      whatsappGroupId: whatsappGroupId,
      membersAdded: contacts.length,
    });
  } catch (error) {
    console.error("Add group members error:", error);
    res.status(500).json({ error: "Failed to add members" });
  }
});

// Remove member from group with WhatsApp sync
app.delete(
  "/api/groups/:groupId/members/:memberId",
  authenticateToken,
  async (req, res) => {
    try {
      const { groupId, memberId } = req.params;

      // Get WhatsApp group ID and member phone
      const [result] = await pool.query(
        `SELECT g.whatsapp_group_id, c.whatsapp
       FROM whatsapp_groups g
       JOIN group_members gm ON g.id = gm.group_id
       JOIN contacts c ON gm.contact_id = c.id
       WHERE g.id = ? AND c.id = ? AND g.user_id = ?`,
        [groupId, memberId, req.user.id],
      );

      if (result.length > 0) {
        const { whatsapp_group_id, whatsapp } = result[0];

        // Remove from WhatsApp group if it exists
        if (whatsapp_group_id) {
          try {
            await whatsappService.removeMemberFromGroup(
              whatsapp_group_id,
              whatsapp,
            );
            console.log(`✅ Member removed from WhatsApp group`);
          } catch (whatsappError) {
            console.error(
              "WhatsApp remove member failed:",
              whatsappError.message,
            );
            // Continue even if WhatsApp fails
          }
        }
      }

      // Remove from database
      await pool.query(
        `DELETE gm FROM group_members gm
       JOIN whatsapp_groups g ON gm.group_id = g.id
       WHERE gm.group_id = ? AND gm.contact_id = ? AND g.user_id = ?`,
        [groupId, memberId, req.user.id],
      );

      res.json({ message: "Member removed successfully" });
    } catch (error) {
      console.error("Remove member error:", error);
      res.status(500).json({ error: "Failed to remove member" });
    }
  },
);

// ==================== UPDATE DOCUMENT SEND ROUTE ====================

// Send document with WhatsApp integration
app.post(
  "/api/send-document",
  authenticateToken,
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { contactIds, groupId } = req.body;
      let contacts = [];
      let whatsappGroupId = null;

      if (groupId) {
        // Get group contacts and WhatsApp group ID
        const [groupInfo] = await pool.query(
          "SELECT whatsapp_group_id FROM whatsapp_groups WHERE id = ? AND user_id = ?",
          [groupId, req.user.id],
        );

        if (groupInfo.length > 0) {
          whatsappGroupId = groupInfo[0].whatsapp_group_id;
        }

        if (!whatsappGroupId) {
          return res.status(400).json({
            error:
              "WhatsApp group not created yet. Please add members to the group first.",
          });
        }

        const [groupContacts] = await pool.query(
          `SELECT c.id, c.name, c.whatsapp
         FROM group_members gm
         JOIN contacts c ON gm.contact_id = c.id
         JOIN whatsapp_groups g ON gm.group_id = g.id
         WHERE gm.group_id = ? AND g.user_id = ?`,
          [groupId, req.user.id],
        );
        contacts = groupContacts;
      } else if (contactIds) {
        const contactIdArray = JSON.parse(contactIds);
        const [selectedContacts] = await pool.query(
          "SELECT id, name, whatsapp FROM contacts WHERE id IN (?) AND user_id = ?",
          [contactIdArray, req.user.id],
        );
        contacts = selectedContacts;
      }

      if (contacts.length === 0 && !whatsappGroupId) {
        return res.status(404).json({ error: "No valid contacts found" });
      }

      const sentTo = [];

      // Send via WhatsApp
      try {
        if (whatsappGroupId) {
          // Send to WhatsApp group
          await whatsappService.sendDocumentToGroup(
            whatsappGroupId,
            req.file.path,
            `📄 ${req.file.originalname}`,
          );
          console.log(`✅ Document sent to WhatsApp group: ${whatsappGroupId}`);

          // Log for all group members
          for (const contact of contacts) {
            sentTo.push({
              name: contact.name,
              whatsapp: contact.whatsapp,
              status: "sent",
            });

            await pool.query(
              "INSERT INTO document_logs (user_id, contact_id, file_name, file_path, status) VALUES (?, ?, ?, ?, ?)",
              [
                req.user.id,
                contact.id,
                req.file.originalname,
                req.file.path,
                "sent",
              ],
            );
          }
        } else {
          // Send to individual contacts
          const phones = contacts.map((c) => c.whatsapp);
          const results = await whatsappService.sendDocumentToMultiple(
            phones,
            req.file.path,
            `📄 ${req.file.originalname}`,
          );

          for (let i = 0; i < contacts.length; i++) {
            const contact = contacts[i];
            const result = results[i];

            sentTo.push({
              name: contact.name,
              whatsapp: contact.whatsapp,
              status: result.status,
            });

            await pool.query(
              "INSERT INTO document_logs (user_id, contact_id, file_name, file_path, status) VALUES (?, ?, ?, ?, ?)",
              [
                req.user.id,
                contact.id,
                req.file.originalname,
                req.file.path,
                result.status,
              ],
            );
          }

          console.log(`✅ Documents sent to ${sentTo.length} contacts`);
        }
      } catch (whatsappError) {
        console.error("WhatsApp send error:", whatsappError.message);
        return res.status(500).json({
          error: `WhatsApp error: ${whatsappError.message}`,
          hint: "Make sure WhatsApp client is ready. Check server logs.",
        });
      }

      res.json({
        message: "Document sent successfully via WhatsApp",
        fileName: req.file.originalname,
        sentTo: sentTo,
      });
    } catch (error) {
      console.error("Send document error:", error);
      res.status(500).json({ error: "Failed to send document" });
    }
  },
);

// Send OTP
app.post("/api/auth/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const [users] = await pool.query("SELECT id FROM users WHERE email = ?", [
      email,
    ]);

    if (users.length === 0) {
      return res.status(404).json({ error: "Email not found" });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query("DELETE FROM otp_codes WHERE email = ?", [email]);

    await pool.query(
      "INSERT INTO otp_codes (email, otp, expires_at) VALUES (?, ?, ?)",
      [email, otp, expiresAt],
    );

    await sendOTPEmail(email, otp);

    res.json({ message: "OTP sent successfully to your email" });
  } catch (error) {
    console.error("Send OTP error:", error);
    res.status(500).json({ error: "Failed to send OTP" });
  }
});

// Reset Password
app.post("/api/auth/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const [otpRecords] = await pool.query(
      "SELECT * FROM otp_codes WHERE email = ? AND otp = ? AND expires_at > NOW()",
      [email, otp],
    );

    if (otpRecords.length === 0) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query("UPDATE users SET password = ? WHERE email = ?", [
      hashedPassword,
      email,
    ]);

    await pool.query("DELETE FROM otp_codes WHERE email = ?", [email]);

    res.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Failed to reset password" });
  }
});

// ==================== CONTACTS ROUTES ====================

// Get all contacts
app.get("/api/contacts", authenticateToken, async (req, res) => {
  try {
    const [contacts] = await pool.query(
      "SELECT id, name, whatsapp, created_at FROM contacts WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id],
    );

    res.json({ contacts });
  } catch (error) {
    console.error("Get contacts error:", error);
    res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

// Add contact
app.post("/api/contacts", authenticateToken, async (req, res) => {
  try {
    const { name, whatsapp } = req.body;

    console.log("Add contact request:", {
      name,
      whatsapp,
      userId: req.user.id,
    });

    if (!name || !whatsapp) {
      return res
        .status(400)
        .json({ error: "Name and WhatsApp number are required" });
    }

    const [result] = await pool.query(
      "INSERT INTO contacts (name, whatsapp, user_id) VALUES (?, ?, ?)",
      [name, whatsapp, req.user.id],
    );

    console.log("Contact added successfully:", result.insertId);

    res.status(201).json({
      message: "Contact added successfully",
      contact: {
        id: result.insertId,
        name,
        whatsapp,
      },
    });
  } catch (error) {
    console.error("Add contact error:", error);
    console.error("Error details:", error.message);
    console.error("Stack:", error.stack);
    res.status(500).json({ error: "Failed to add contact" });
  }
});

// Update contact
app.put("/api/contacts/:id", authenticateToken, async (req, res) => {
  try {
    const contactId = req.params.id;
    const { name, whatsapp } = req.body;

    if (!name || !whatsapp) {
      return res
        .status(400)
        .json({ error: "Name and WhatsApp number are required" });
    }

    const [result] = await pool.query(
      "UPDATE contacts SET name = ?, whatsapp = ? WHERE id = ? AND user_id = ?",
      [name, whatsapp, contactId, req.user.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Contact not found" });
    }

    res.json({
      message: "Contact updated successfully",
      contact: {
        id: contactId,
        name,
        whatsapp,
      },
    });
  } catch (error) {
    console.error("Update contact error:", error);
    res.status(500).json({ error: "Failed to update contact" });
  }
});

// Delete contact
app.delete("/api/contacts/:id", authenticateToken, async (req, res) => {
  try {
    const contactId = req.params.id;

    await pool.query("DELETE FROM contacts WHERE id = ? AND user_id = ?", [
      contactId,
      req.user.id,
    ]);

    res.json({ message: "Contact deleted successfully" });
  } catch (error) {
    console.error("Delete contact error:", error);
    res.status(500).json({ error: "Failed to delete contact" });
  }
});

// ==================== GROUPS ROUTES ====================

// Get all groups
app.get("/api/groups", authenticateToken, async (req, res) => {
  try {
    const [groups] = await pool.query(
      `SELECT g.*, COUNT(DISTINCT gm.contact_id) as member_count
       FROM whatsapp_groups g
       LEFT JOIN group_members gm ON g.id = gm.group_id
       WHERE g.user_id = ?
       GROUP BY g.id
       ORDER BY g.created_at DESC`,
      [req.user.id],
    );

    res.json({ groups });
  } catch (error) {
    console.error("Get groups error:", error);
    res.status(500).json({ error: "Failed to fetch groups" });
  }
});

// Create group
app.post("/api/groups", authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Group name is required" });
    }

    const [result] = await pool.query(
      "INSERT INTO whatsapp_groups (name, description, user_id) VALUES (?, ?, ?)",
      [name, description || null, req.user.id],
    );

    res.status(201).json({
      message: "Group created successfully",
      group: {
        id: result.insertId,
        name,
        description,
      },
    });
  } catch (error) {
    console.error("Create group error:", error);
    res.status(500).json({ error: "Failed to create group" });
  }
});

// Get group members
app.get("/api/groups/:id/members", authenticateToken, async (req, res) => {
  try {
    const groupId = req.params.id;

    const [members] = await pool.query(
      `SELECT c.id, c.name, c.whatsapp
       FROM group_members gm
       JOIN contacts c ON gm.contact_id = c.id
       JOIN whatsapp_groups g ON gm.group_id = g.id
       WHERE gm.group_id = ? AND g.user_id = ?`,
      [groupId, req.user.id],
    );

    res.json({ members });
  } catch (error) {
    console.error("Get group members error:", error);
    res.status(500).json({ error: "Failed to fetch group members" });
  }
});

// Add members to group
app.post("/api/groups/:id/members", authenticateToken, async (req, res) => {
  try {
    const groupId = req.params.id;
    const { contactIds } = req.body;

    if (!contactIds || contactIds.length === 0) {
      return res.status(400).json({ error: "Contact IDs are required" });
    }

    const [groups] = await pool.query(
      "SELECT id FROM whatsapp_groups WHERE id = ? AND user_id = ?",
      [groupId, req.user.id],
    );

    if (groups.length === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    for (const contactId of contactIds) {
      await pool.query(
        "INSERT IGNORE INTO group_members (group_id, contact_id) VALUES (?, ?)",
        [groupId, contactId],
      );
    }

    res.json({ message: "Members added successfully" });
  } catch (error) {
    console.error("Add group members error:", error);
    res.status(500).json({ error: "Failed to add members" });
  }
});

// Remove member from group
app.delete(
  "/api/groups/:groupId/members/:memberId",
  authenticateToken,
  async (req, res) => {
    try {
      const { groupId, memberId } = req.params;

      await pool.query(
        `DELETE gm FROM group_members gm
       JOIN whatsapp_groups g ON gm.group_id = g.id
       WHERE gm.group_id = ? AND gm.contact_id = ? AND g.user_id = ?`,
        [groupId, memberId, req.user.id],
      );

      res.json({ message: "Member removed successfully" });
    } catch (error) {
      console.error("Remove member error:", error);
      res.status(500).json({ error: "Failed to remove member" });
    }
  },
);

// Delete group
app.delete("/api/groups/:id", authenticateToken, async (req, res) => {
  try {
    const groupId = req.params.id;

    await pool.query(
      "DELETE FROM whatsapp_groups WHERE id = ? AND user_id = ?",
      [groupId, req.user.id],
    );

    res.json({ message: "Group deleted successfully" });
  } catch (error) {
    console.error("Delete group error:", error);
    res.status(500).json({ error: "Failed to delete group" });
  }
});

// ==================== DOCUMENT ROUTES ====================

// Send document
app.post(
  "/api/send-document",
  authenticateToken,
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { contactIds, groupId } = req.body;
      let contacts = [];

      if (groupId) {
        const [groupContacts] = await pool.query(
          `SELECT c.id, c.name, c.whatsapp
         FROM group_members gm
         JOIN contacts c ON gm.contact_id = c.id
         JOIN whatsapp_groups g ON gm.group_id = g.id
         WHERE gm.group_id = ? AND g.user_id = ?`,
          [groupId, req.user.id],
        );
        contacts = groupContacts;
      } else if (contactIds) {
        const contactIdArray = JSON.parse(contactIds);
        const [selectedContacts] = await pool.query(
          "SELECT id, name, whatsapp FROM contacts WHERE id IN (?) AND user_id = ?",
          [contactIdArray, req.user.id],
        );
        contacts = selectedContacts;
      }

      if (contacts.length === 0) {
        return res.status(404).json({ error: "No valid contacts found" });
      }

      const sentTo = [];

      for (const contact of contacts) {
        console.log(
          `Sending ${req.file.filename} to ${contact.name} (${contact.whatsapp})`,
        );

        sentTo.push({
          name: contact.name,
          whatsapp: contact.whatsapp,
          status: "sent",
        });

        await pool.query(
          "INSERT INTO document_logs (user_id, contact_id, file_name, file_path, status) VALUES (?, ?, ?, ?, ?)",
          [
            req.user.id,
            contact.id,
            req.file.originalname,
            req.file.path,
            "sent",
          ],
        );
      }

      res.json({
        message: "Document sent successfully",
        fileName: req.file.originalname,
        sentTo: sentTo,
      });
    } catch (error) {
      console.error("Send document error:", error);
      res.status(500).json({ error: "Failed to send document" });
    }
  },
);

// Get document logs
app.get("/api/document-logs", authenticateToken, async (req, res) => {
  try {
    const [logs] = await pool.query(
      `SELECT dl.id, dl.file_name, dl.status, dl.sent_at, c.name as contact_name, c.whatsapp
       FROM document_logs dl
       LEFT JOIN contacts c ON dl.contact_id = c.id
       WHERE dl.user_id = ?
       ORDER BY dl.sent_at DESC
       LIMIT 100`,
      [req.user.id],
    );

    res.json({ logs });
  } catch (error) {
    console.error("Get logs error:", error);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

// ==================== UTILITY ROUTES ====================

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 as test");
    res.json({ status: "ok", message: "Database connected", data: rows });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error("Error:", err);

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "File size too large. Maximum 10MB allowed." });
    }
    return res.status(400).json({ error: err.message });
  }

  res.status(500).json({ error: err.message || "Internal server error" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Add at the end of server.js before app.listen()
console.log("📱 WhatsApp integration enabled");
console.log("⏳ Waiting for QR code scan...");

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API endpoint: http://localhost:${PORT}/api`);
});
