import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

async function makeAdmin() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/blog-app');
  const user = await User.findOneAndUpdate(
    { email: 'testuser@example.com' },
    { role: 'admin' },
    { new: true }
  );
  if (user) {
    console.log(`Пользователь ${user.email} теперь админ!`);
  } else {
    console.log('Пользователь не найден!');
  }
  await mongoose.disconnect();
}

makeAdmin().catch(e => { console.error(e); process.exit(1); }); 