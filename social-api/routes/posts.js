const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

router.get('/feed', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const followingList = await Follow.find({ follower: req.user._id }).select('following');
    const followingIds = followingList.map(f => f.following);
    followingIds.push(req.user._id);

    const posts = await Post.find({ author: { $in: followingIds } })
      .populate('author', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({ author: { $in: followingIds } });

    let likedPostIds = new Set();
    if (posts.length > 0) {
      const postIds = posts.map(p => p._id);
      const userLikes = await Like.find({ user: req.user._id, post: { $in: postIds } });
      likedPostIds = new Set(userLikes.map(l => l.post.toString()));
    }

    const postsWithLiked = posts.map(p => ({
      ...p.toObject(),
      liked: likedPostIds.has(p._id.toString()),
    }));

    res.json({ posts: postsWithLiked, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/explore', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { tag } = req.query;

    const query = tag ? { tags: tag } : {};

    const posts = await Post.find(query)
      .populate('author', 'username displayName avatar')
      .sort({ likesCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments(query);
    res.json({ posts, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { content, imageUrl, tags } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required' });

    const post = new Post({
      author: req.user._id,
      content,
      imageUrl: imageUrl || '',
      tags: tags || [],
    });
    await post.save();

    await User.findByIdAndUpdate(req.user._id, { $inc: { postsCount: 1 } });
    await post.populate('author', 'username displayName avatar');

    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username displayName avatar');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Cannot edit another user\'s post' });
    }

    const { content, imageUrl, tags } = req.body;
    if (content !== undefined) post.content = content;
    if (imageUrl !== undefined) post.imageUrl = imageUrl;
    if (tags !== undefined) post.tags = tags;
    await post.save();
    await post.populate('author', 'username displayName avatar');
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Cannot delete another user\'s post' });
    }
    await post.deleteOne();
    await Like.deleteMany({ post: req.params.id });
    await Comment.deleteMany({ post: req.params.id });
    await User.findByIdAndUpdate(req.user._id, { $inc: { postsCount: -1 } });
    res.json({ message: 'Post deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
