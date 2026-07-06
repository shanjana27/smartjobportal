require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const users = await User.find({}).select('name email role');
  console.log('Total users:', users.length);
  users.forEach(u => console.log(u.role, '|', u.email, '|', u.name));
  await mongoose.disconnect();
}).catch(e => console.error(e.message));
