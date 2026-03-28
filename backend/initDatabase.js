const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const createDatabase = async () => {
  let connection;

  try {
    console.log("🚀 Starting database initialization...\n");

    // Step 1: Connect to MySQL/MariaDB server (without database)
    console.log("📡 Connecting to MariaDB server...");
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
    });
    console.log("✅ Connected to MariaDB server successfully!\n");

    // Step 2: Create database
    const dbName = process.env.DB_NAME || "whatsapp_sender";
    console.log(`📦 Creating database '${dbName}'...`);
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    console.log(`✅ Database '${dbName}' created successfully!\n`);

    // Step 3: Use the database
    await connection.query(`USE ${dbName}`);
    console.log(`✅ Using database '${dbName}'\n`);

    // Step 4: Create users table
    console.log("📋 Creating table: users");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL COMMENT 'User full name',
        email VARCHAR(255) UNIQUE NOT NULL COMMENT 'User email (unique)',
        password VARCHAR(255) NOT NULL COMMENT 'Hashed password',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Account creation time',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update time',
        INDEX idx_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores user accounts'
    `);
    console.log('✅ Table "users" created successfully!');

    // Step 5: Create contacts table
    console.log("📋 Creating table: contacts");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL COMMENT 'Contact name',
        whatsapp VARCHAR(20) NOT NULL COMMENT 'WhatsApp number with country code',
        user_id INT NOT NULL COMMENT 'Owner user ID',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Contact creation time',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update time',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores user contacts'
    `);
    console.log('✅ Table "contacts" created successfully!');

    // Step 6: Create otp_codes table
    console.log("📋 Creating table: otp_codes");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS otp_codes (
        id INT PRIMARY KEY AUTO_INCREMENT,
        email VARCHAR(255) NOT NULL COMMENT 'Email for which OTP is generated',
        otp VARCHAR(6) NOT NULL COMMENT '6-digit OTP code',
        expires_at TIMESTAMP NOT NULL COMMENT 'OTP expiration time (10 minutes)',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'OTP generation time',
        INDEX idx_email (email),
        INDEX idx_expires (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores OTP codes for password reset'
    `);
    console.log('✅ Table "otp_codes" created successfully!');

    // Step 7: Create document_logs table
    console.log("📋 Creating table: document_logs");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS document_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL COMMENT 'User who sent the document',
        contact_id INT NOT NULL COMMENT 'Contact who received the document',
        file_name VARCHAR(255) NOT NULL COMMENT 'Original file name',
        file_path VARCHAR(500) NOT NULL COMMENT 'Server file path',
        status ENUM('sent', 'failed', 'pending') DEFAULT 'sent' COMMENT 'Sending status',
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Time when document was sent',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_sent_at (sent_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores document sending history'
    `);
    console.log('✅ Table "document_logs" created successfully!\n');

    // Step 8: Create whatsapp_groups table
    console.log("📋 Creating table: whatsapp_groups");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS whatsapp_groups (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL COMMENT 'Group name',
        description TEXT COMMENT 'Group description',
        user_id INT NOT NULL COMMENT 'Owner user ID',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Group creation time',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update time',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores WhatsApp groups'
    `);
    console.log('✅ Table "whatsapp_groups" created successfully!');

    // Step 9: Create group_members table
    console.log("📋 Creating table: group_members");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS group_members (
        id INT PRIMARY KEY AUTO_INCREMENT,
        group_id INT NOT NULL COMMENT 'Group ID',
        contact_id INT NOT NULL COMMENT 'Contact ID',
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'When member was added',
        FOREIGN KEY (group_id) REFERENCES whatsapp_groups(id) ON DELETE CASCADE,
        FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
        UNIQUE KEY unique_member (group_id, contact_id),
        INDEX idx_group_id (group_id),
        INDEX idx_contact_id (contact_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores group members'
    `);
    console.log('✅ Table "group_members" created successfully!\n');

    // Step 10: Check if sample data already exists
    console.log("🔍 Checking for existing data...");
    const [existingUsers] = await connection.query(
      "SELECT COUNT(*) as count FROM users",
    );

    if (existingUsers[0].count === 0) {
      console.log("📝 No existing data found. Inserting sample data...\n");

      // Insert sample users
      console.log("👤 Creating sample users...");
      const hashedPassword = await bcrypt.hash("password123", 10);

      const sampleUsers = [
        ["Test User", "test@example.com", hashedPassword],
        ["Rahul Sharma", "rahul@example.com", hashedPassword],
        ["Priya Singh", "priya@example.com", hashedPassword],
      ];

      const userIds = [];
      for (const [name, email, password] of sampleUsers) {
        const [result] = await connection.query(
          "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
          [name, email, password],
        );
        userIds.push(result.insertId);
        console.log(`   ✓ Created user: ${email} (ID: ${result.insertId})`);
      }

      console.log("\n📇 Creating sample contacts...");

      // Sample contacts for first user
      const contactsUser1 = [
        ["Rajesh Kumar", "+91 98765 43210"],
        ["Priya Sharma", "+91 98765 43211"],
        ["Amit Patel", "+91 98765 43212"],
        ["Sneha Reddy", "+91 98765 43213"],
        ["Vikram Singh", "+91 98765 43214"],
      ];

      for (const [name, whatsapp] of contactsUser1) {
        await connection.query(
          "INSERT INTO contacts (name, whatsapp, user_id) VALUES (?, ?, ?)",
          [name, whatsapp, userIds[0]],
        );
        console.log(`   ✓ Added contact: ${name} (${whatsapp})`);
      }

      // Sample contacts for second user
      const contactsUser2 = [
        ["Anita Desai", "+91 98765 43215"],
        ["Suresh Gupta", "+91 98765 43216"],
        ["Deepak Verma", "+91 98765 43217"],
      ];

      for (const [name, whatsapp] of contactsUser2) {
        await connection.query(
          "INSERT INTO contacts (name, whatsapp, user_id) VALUES (?, ?, ?)",
          [name, whatsapp, userIds[1]],
        );
        console.log(`   ✓ Added contact: ${name} (${whatsapp})`);
      }

      console.log("\n📊 Sample data inserted successfully!");

      // Insert sample groups
      console.log("\n👥 Creating sample groups...");

      const [groupResult1] = await connection.query(
        "INSERT INTO whatsapp_groups (name, description, user_id) VALUES (?, ?, ?)",
        ["Family Group", "Family members group", userIds[0]],
      );
      console.log(
        `   ✓ Created group: Family Group (ID: ${groupResult1.insertId})`,
      );

      const [groupResult2] = await connection.query(
        "INSERT INTO whatsapp_groups (name, description, user_id) VALUES (?, ?, ?)",
        ["Work Team", "Office colleagues", userIds[0]],
      );
      console.log(
        `   ✓ Created group: Work Team (ID: ${groupResult2.insertId})`,
      );

      // Add members to groups
      const [allContacts] = await connection.query(
        "SELECT id FROM contacts WHERE user_id = ? LIMIT 3",
        [userIds[0]],
      );

      for (const contact of allContacts) {
        await connection.query(
          "INSERT INTO group_members (group_id, contact_id) VALUES (?, ?)",
          [groupResult1.insertId, contact.id],
        );
      }
      console.log(`   ✓ Added ${allContacts.length} members to Family Group`);
    } else {
      console.log(
        `✅ Database already contains ${existingUsers[0].count} user(s). Skipping sample data insertion.\n`,
      );
    }

    // Step 9: Display summary
    console.log("\n" + "=".repeat(60));
    console.log("📊 DATABASE SUMMARY");
    console.log("=".repeat(60));

    const [users] = await connection.query(
      "SELECT COUNT(*) as count FROM users",
    );
    const [contacts] = await connection.query(
      "SELECT COUNT(*) as count FROM contacts",
    );
    const [otps] = await connection.query(
      "SELECT COUNT(*) as count FROM otp_codes",
    );
    const [logs] = await connection.query(
      "SELECT COUNT(*) as count FROM document_logs",
    );
    const [groups] = await connection.query(
      "SELECT COUNT(*) as count FROM whatsapp_groups",
    );
    const [members] = await connection.query(
      "SELECT COUNT(*) as count FROM group_members",
    );

    console.log(`📌 Database Name: ${dbName}`);
    console.log(`👥 Total Users: ${users[0].count}`);
    console.log(`📇 Total Contacts: ${contacts[0].count}`);
    console.log(`👪 Total Groups: ${groups[0].count}`);
    console.log(`👤 Total Group Members: ${members[0].count}`);
    console.log(`🔐 Active OTPs: ${otps[0].count}`);
    console.log(`📄 Document Logs: ${logs[0].count}`);
    console.log("=".repeat(60));

    // Display login credentials
    if (existingUsers[0].count === 0 || users[0].count > 0) {
      console.log("\n🔑 LOGIN CREDENTIALS:");
      console.log("━".repeat(60));

      const [userList] = await connection.query(
        "SELECT name, email FROM users LIMIT 5",
      );
      userList.forEach((user, index) => {
        console.log(`${index + 1}. Email: ${user.email}`);
        console.log(`   Password: password123`);
        console.log(`   Name: ${user.name}`);
        if (index < userList.length - 1) console.log("");
      });
      console.log("━".repeat(60));
    }

    // Display table structure
    console.log("\n📋 DATABASE TABLES:");
    console.log("━".repeat(60));
    const [tables] = await connection.query("SHOW TABLES");
    tables.forEach((table, index) => {
      const tableName = Object.values(table)[0];
      console.log(`${index + 1}. ${tableName}`);
    });
    console.log("━".repeat(60));

    console.log("\n✅ Database initialization completed successfully!");
    console.log("\n🚀 Next Steps:");
    console.log("   1. Start the server: npm start");
    console.log("   2. Or run in dev mode: npm run dev");
    console.log("   3. Server will be available at: http://localhost:5000");
    console.log("   4. Test API health: http://localhost:5000/api/health");
    console.log(
      "   5. Test DB connection: http://localhost:5000/api/test-db\n",
    );

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error("\n❌ ERROR during database initialization:");
    console.error("━".repeat(60));
    console.error(`Error Type: ${error.code || "Unknown"}`);
    console.error(`Message: ${error.message}`);
    console.error("━".repeat(60));

    if (error.code === "ER_ACCESS_DENIED_ERROR") {
      console.error(
        "\n💡 SOLUTION: Check your database credentials in .env file",
      );
      console.error("   - DB_USER (default: root)");
      console.error("   - DB_PASSWORD (your database password)");
      console.error("   - DB_HOST (default: localhost)");
    } else if (error.code === "ECONNREFUSED") {
      console.error("\n💡 SOLUTION: Make sure MariaDB/MySQL is running");
      console.error("   Windows: Check XAMPP/WAMP is running");
      console.error("   Linux: sudo systemctl start mariadb");
      console.error("   Mac: brew services start mariadb");
    } else if (error.code === "ER_BAD_DB_ERROR") {
      console.error(
        "\n💡 SOLUTION: Database creation failed. Check permissions.",
      );
    }

    console.error("\n📖 For more help, check README.md file\n");

    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
};

// Run the database initialization
console.log("\n" + "=".repeat(60));
console.log("🗄️  WHATSAPP DOCUMENT SENDER - DATABASE SETUP");
console.log("=".repeat(60) + "\n");

createDatabase();
