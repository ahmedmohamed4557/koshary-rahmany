const express = require('express');
const router = express.Router();
const Follow = require('../models/Follow');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

router.post('/:userId', authenticate, async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.userId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const existing = await Follow.findOne({ follower: req.user._id, following: req.params.userId });
    if (existing) {
      return res.status(409).json({ error: 'Already following this user', following: true });
    }

    const follow = new Follow({ follower: req.user._id, following: req.params.userId });
    await follow.save();

    await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: 1 } });
    await User.findByIdAndUpdate(req.params.userId, { $inc: { followersCount: 1 } });

    res.status(201).json({ message: `Now following ${targetUser.username}`, following: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:userId', authenticate, async (req, res) => {
  try {
    const follow = await Follow.findOneAndDelete({ follower: req.user._id, following: req.params.userId });
    if (!follow) return res.status(404).json({ error: 'Not following this user' });

    await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: -1 } });
    await User.findByIdAndUpdate(req.params.userId, { $inc: { followersCount: -1 } });

    res.json({ message: 'Unfollowed successfully', following: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:userId/check', authenticate, async (req, res) => {
  try {
    const follow = await Follow.findOne({ follower: req.user._id, following: req.params.userId });
    res.json({ following: !!follow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
