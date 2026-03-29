#!/usr/bin/env node

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/social_app';

const ADMIN_DATA = {
  username: 'ghoul',
  email: 'gh@g.com',
  password: '152488+aA',
  displayName: 'Admin',
  bio: 'System Administrator',
  isAdmin: true,
};

async function createAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ username: ADMIN_DATA.username });
    if (existingAdmin) {
      console.log('⚠️ Admin user already exists!');
      console.log(`\n📊 Current Admin Info:`);
      console.log(`   👤 Username: ${existingAdmin.username}`);
      console.log(`   📧 Email: ${existingAdmin.email}`);
      console.log(`   👑 Is Admin: ${existingAdmin.isAdmin}`);
      await mongoose.disconnect();
      return;
    }

    // Create admin user
    console.log('👑 Creating admin user...');
    const admin = await User.create(ADMIN_DATA);

    console.log('\n✅ Admin account created successfully!');
    console.log(`\n🔐 Admin Credentials:`);
    console.log(`   👤 Username: ${admin.username}`);
    console.log(`   📧 Email: ${admin.email}`);
    console.log(`   🔑 Password: ${ADMIN_DATA.password}`);
    console.log(`   👑 Admin: Yes`);

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
}

createAdmin();
