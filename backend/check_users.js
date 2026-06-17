const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  email: String,
  role: String,
  phone: String,
  name: String
}, { strict: false });

const User = mongoose.model('User', UserSchema);

mongoose.connect('mongodb://127.0.0.1:27017/iri_apex')
  .then(async () => {
    console.log('Connected to DB');
    const users = await User.find({});
    console.log('USERS IN DB:', JSON.stringify(users.map(u => ({ id: u._id, email: u.email, role: u.role, phone: u.phone, name: u.name }))));
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
