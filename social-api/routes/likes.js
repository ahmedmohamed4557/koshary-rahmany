const express = require('express');
const router = express.Router();
const Like = require('../models/Like');
const Post = require('../models/Post');
const { authenticate } = require('../middleware/auth');

router.post('/post/:postId', authenticate, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const existing = await Like.findOne({ post: req.params.postId, user: req.user._id });
    if (existing) {
      return res.status(409).json({ error: 'Already liked this post', liked: true });
    }

    const like = new Like({ post: req.params.postId, user: req.user._id });
    await like.save();
    await Post.findByIdAndUpdate(req.params.postId, { $inc: { likesCount: 1 } });

    res.status(201).json({ message: 'Post liked', liked: true, likesCount: post.likesCount + 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/post/:postId', authenticate, async (req, res) => {
  try {
    const like = await Like.findOneAndDelete({ post: req.params.postId, user: req.user._id });
    if (!like) return res.status(404).json({ error: 'Like not found' });

    const post = await Post.findByIdAndUpdate(
      req.params.postId,
      { $inc: { likesCount: -1 } },
      { new: true }
    );

    res.json({ message: 'Post unliked', liked: false, likesCount: post.likesCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/post/:postId', async (req, res) => {
  try {
    const likes = await Like.find({ post: req.params.postId })
      .populate('user', 'username displayName avatar')
      .sort({ createdAt: -1 });
    res.json(likes.map(l => l.user));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/post/:postId/check', authenticate, async (req, res) => {
  try {
    const like = await Like.findOne({ post: req.params.postId, user: req.user._id });
    res.json({ liked: !!like });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
