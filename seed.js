require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Settings = require('./models/Settings');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/adlinkfly');
  console.log('✅ Connected to MongoDB');

  // Create admin user
  const existing = await User.findOne({ email: 'admin@adlinkfly.com' });
  if (!existing) {
    await User.create({
      username: 'admin',
      email: 'admin@adlinkfly.com',
      password: 'admin123',
      isAdmin: true,
      isActive: true
    });
    console.log('✅ Admin user created:');
    console.log('   Email:    admin@adlinkfly.com');
    console.log('   Password: admin123');
  } else {
    console.log('ℹ️  Admin user already exists');
  }

  // Create default settings
  const settings = await Settings.getSettings();
  console.log('✅ Default settings initialized');
  console.log('   CPM Rate:       $' + settings.cpmRate);
  console.log('   Min Withdrawal: $' + settings.minWithdrawal);
  console.log('   Referral Rate:  ' + settings.referralRate + '%');

  console.log('\n🚀 Seed complete! Run: npm start');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
