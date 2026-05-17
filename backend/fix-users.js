require('dotenv').config();
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/everything';
mongoose.connect(MONGO_URI).then(async () => {
  const result = await mongoose.connection.collection('users').updateMany(
    { emailVerified: { $exists: false } },
    { $set: { emailVerified: true } }
  );
  console.log('✅ ' + result.modifiedCount + ' utilisateur(s) mis à jour.');
  process.exit(0);
}).catch(err => { console.error('❌', err.message); process.exit(1); });