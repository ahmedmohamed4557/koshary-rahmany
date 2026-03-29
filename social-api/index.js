const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const likeRoutes = require('./routes/likes');
const followRoutes = require('./routes/follows');
const simulateRoutes = require('./routes/simulate');

const app = express();
const PORT = process.env.PORT || process.env.SOCIAL_PORT || 3000;
const rawUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/social_app';
const MONGODB_URI = rawUri.trim().replace(/^["']|["']$/g, '');

app.use(cors());
app.use(express.json());

const uriPreview = MONGODB_URI.substring(0, 20) + '...' + MONGODB_URI.slice(-10);
console.log(`🔌 Connecting to MongoDB: ${uriPreview}`);

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.error('   URI starts with:', MONGODB_URI.substring(0, 30));
    process.exit(1);
  });

app.get('/', (req, res) => {
  res.json({
    message: 'Social Media API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth (register, login)',
      users: '/api/users (CRUD, search, profile)',
      posts: '/api/posts (CRUD, feed)',
      comments: '/api/comments (CRUD on posts)',
      likes: '/api/likes (like/unlike posts)',
      follows: '/api/follows (follow/unfollow users)',
      simulate: '/api/simulate (AI user simulation)',
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/simulate', simulateRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`🚀 Social API running on port ${PORT}`);
});

module.exports = app;
