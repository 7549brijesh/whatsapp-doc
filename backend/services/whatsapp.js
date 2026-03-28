const { Client, LocalAuth, MessageMedia } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const fs = require("fs").promises;

class WhatsAppService {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.groupCache = new Map(); // Cache group IDs
  }

  async initialize() {
    console.log("🚀 Initializing WhatsApp client...");

    this.client = new Client({
      authStrategy: new LocalAuth({
        clientId: "whatsapp-doc-sender",
      }),
      puppeteer: {
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-accelerated-2d-canvas",
          "--no-first-run",
          "--no-zygote",
          "--disable-gpu",
        ],
      },
    });

    // QR Code event
    this.client.on("qr", (qr) => {
      console.log("\n📱 Scan this QR code with your WhatsApp:");
      qrcode.generate(qr, { small: true });
      console.log(
        "\n👆 Open WhatsApp → Settings → Linked Devices → Link a Device\n",
      );
    });

    // Ready event
    this.client.on("ready", () => {
      console.log("✅ WhatsApp client is ready!");
      this.isReady = true;
    });

    // Authenticated event
    this.client.on("authenticated", () => {
      console.log("✅ WhatsApp authenticated successfully!");
    });

    // Disconnected event
    this.client.on("disconnected", (reason) => {
      console.log("❌ WhatsApp disconnected:", reason);
      this.isReady = false;
    });

    // Auth failure event
    this.client.on("auth_failure", (msg) => {
      console.error("❌ WhatsApp authentication failed:", msg);
      this.isReady = false;
    });

    await this.client.initialize();
  }

  // Check if client is ready
  checkReady() {
    if (!this.isReady) {
      throw new Error("WhatsApp client is not ready. Please scan QR code.");
    }
  }

  // Format phone number to WhatsApp ID
  formatPhoneNumber(phone) {
    // Remove all non-numeric characters except +
    let cleaned = phone.replace(/[^\d+]/g, "");

    // Remove + if present
    if (cleaned.startsWith("+")) {
      cleaned = cleaned.substring(1);
    }

    // Add country code if not present (assuming India +91)
    if (!cleaned.startsWith("91") && cleaned.length === 10) {
      cleaned = "91" + cleaned;
    }

    return cleaned + "@c.us";
  }

  // In whatsapp.js add this test function
  async sendTestMessage(groupId) {
    const chat = await this.client.getChatById(groupId);
    await chat.sendMessage("Test message 📱");
    console.log("✅ Test message sent");
  }

  // Create WhatsApp Group
  async createGroup(groupName, memberPhones) {
    this.checkReady();

    try {
      console.log(`📱 Creating WhatsApp group: ${groupName}`);

      // Format all phone numbers
      const participantIds = memberPhones.map((phone) =>
        this.formatPhoneNumber(phone),
      );

      // Create group
      const group = await this.client.createGroup(groupName, participantIds);

      console.log(`✅ Group created: ${group.gid._serialized}`);

      // Cache group ID
      this.groupCache.set(groupName, group.gid._serialized);

      return {
        success: true,
        groupId: group.gid._serialized,
        groupName: groupName,
        participants: participantIds.length,
      };
    } catch (error) {
      console.error("❌ Error creating group:", error.message);
      throw new Error(`Failed to create WhatsApp group: ${error.message}`);
    }
  }

  // Add members to existing group
  async addMembersToGroup(groupId, memberPhones) {
    this.checkReady();

    try {
      console.log(
        `📱 Adding ${memberPhones.length} members to group: ${groupId}`,
      );

      // Format phone numbers
      const participantIds = memberPhones.map((phone) =>
        this.formatPhoneNumber(phone),
      );

      // Get group chat
      const chat = await this.client.getChatById(groupId);

      // Add participants
      const results = [];
      for (const participantId of participantIds) {
        try {
          await chat.addParticipants([participantId]);
          results.push({ phone: participantId, status: "added" });
          console.log(`✅ Added: ${participantId}`);
        } catch (err) {
          results.push({
            phone: participantId,
            status: "failed",
            error: err.message,
          });
          console.log(`❌ Failed to add: ${participantId}`);
        }
      }

      return {
        success: true,
        results: results,
      };
    } catch (error) {
      console.error("❌ Error adding members:", error.message);
      throw new Error(`Failed to add members: ${error.message}`);
    }
  }

  // Remove member from group
  async removeMemberFromGroup(groupId, memberPhone) {
    this.checkReady();

    try {
      console.log(`📱 Removing member from group: ${groupId}`);

      const participantId = this.formatPhoneNumber(memberPhone);
      const chat = await this.client.getChatById(groupId);

      await chat.removeParticipants([participantId]);

      console.log(`✅ Member removed: ${participantId}`);

      return { success: true };
    } catch (error) {
      console.error("❌ Error removing member:", error.message);
      throw new Error(`Failed to remove member: ${error.message}`);
    }
  }

  // Send document to individual contact
  async sendDocument(phone, filePath, caption = "") {
    this.checkReady();

    try {
      console.log(`📄 Sending document to: ${phone}`);

      const chatId = this.formatPhoneNumber(phone);

      // Read file and create media
      const media = MessageMedia.fromFilePath(filePath);

      // Send document
      await this.client.sendMessage(chatId, media, { caption });

      console.log(`✅ Document sent to: ${phone}`);

      return { success: true, recipient: phone };
    } catch (error) {
      console.error(`❌ Error sending to ${phone}:`, error.message);
      throw new Error(`Failed to send document: ${error.message}`);
    }
  }

  // Send document to group
  async sendDocumentToGroup(groupId, filePath, caption = "") {
    this.checkReady();

    try {
      console.log(`📄 Sending document to group: ${groupId}`);

      // Read file and create media
      const media = MessageMedia.fromFilePath(filePath);

      // Send to group
      await this.client.sendMessage(groupId, media, { caption });

      console.log(`✅ Document sent to group: ${groupId}`);

      return { success: true, groupId };
    } catch (error) {
      console.error("❌ Error sending to group:", error.message);
      throw new Error(`Failed to send document to group: ${error.message}`);
    }
  }

  // Send document to multiple contacts
  async sendDocumentToMultiple(phones, filePath, caption = "") {
    this.checkReady();

    const results = [];

    for (const phone of phones) {
      try {
        await this.sendDocument(phone, filePath, caption);
        results.push({ phone, status: "sent" });
      } catch (error) {
        results.push({ phone, status: "failed", error: error.message });
      }

      // Add small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return results;
  }

  // Get group info
  async getGroupInfo(groupId) {
    this.checkReady();

    try {
      const chat = await this.client.getChatById(groupId);

      return {
        id: chat.id._serialized,
        name: chat.name,
        participants: chat.participants.length,
        isGroup: chat.isGroup,
      };
    } catch (error) {
      console.error("❌ Error getting group info:", error.message);
      return null;
    }
  }

  // Check if number exists on WhatsApp
  async isRegisteredUser(phone) {
    this.checkReady();

    try {
      const numberId = this.formatPhoneNumber(phone);
      const isRegistered = await this.client.isRegisteredUser(numberId);
      return isRegistered;
    } catch (error) {
      console.error("❌ Error checking number:", error.message);
      return false;
    }
  }

  // Get client status
  getStatus() {
    return {
      isReady: this.isReady,
      isConnected: this.client ? true : false,
    };
  }

  // Disconnect client
  async disconnect() {
    if (this.client) {
      await this.client.destroy();
      this.isReady = false;
      console.log("✅ WhatsApp client disconnected");
    }
  }
}

// Create singleton instance
const whatsappService = new WhatsAppService();

module.exports = whatsappService;
