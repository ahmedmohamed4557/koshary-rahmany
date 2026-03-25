const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');

const AI_POST_TEMPLATES = [
  "Just thinking about how technology is changing our daily lives. What do you think? 🤔 #tech #future",
  "Beautiful morning today! Sometimes the simplest moments are the most meaningful. ☀️ #life #mindfulness",
  "Working on a new project that's really challenging but so rewarding. Keep pushing forward! 💪 #motivation",
  "Anyone else obsessed with trying new recipes lately? Made the most amazing pasta today! 🍝 #food #cooking",
  "Reading is the best escape. Currently halfway through an incredible book. What are you reading? 📚 #books",
  "The gym at 6am is where the magic happens. Early risers, where are you? 🏋️ #fitness #health",
  "Throwback to last summer's adventures. Can't wait for the next trip! ✈️ #travel #memories",
  "Coffee first, then adulting. This is not optional. ☕ #morning #coffee",
  "Just watched an amazing documentary. My mind is blown. Highly recommend. 🎬 #documentary #learning",
  "Random thought: kindness is free but absolutely priceless. Spread it everywhere. 💙 #positivity",
  "Starting something new today. Nervous but excited. Wish me luck! 🌟 #newbeginnings",
  "AI is not replacing creativity — it's amplifying it. Unpopular opinion? #tech #AI #creativity",
  "The best investment you can make is in yourself. Education, health, mindset. 📈 #selfimprovement",
  "Late night coding session hits different. Flow state is real. 💻 #developer #coding",
  "Nature walks are the best therapy. No phone, just fresh air and thoughts. 🌿 #nature #mentalhealth",
];

const AI_COMMENT_TEMPLATES = [
  "This is so relatable! 😄",
  "100% agree with this!",
  "Love this perspective!",
  "This made my day 🙌",
  "Totally needed to read this today",
  "Great point! Never thought about it this way",
  "So true! Thanks for sharing",
  "This resonates deeply 💯",
  "Wow, this is inspiring!",
  "More people need to see this!",
  "Couldn't agree more 👏",
  "This is exactly what I was thinking!",
  "Such a wholesome post ❤️",
  "Keep it up! Amazing content",
  "This is gold 🔥",
];

const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

const getRandomSubset = (arr, max) => {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  const count = Math.floor(Math.random() * max) + 1;
  return shuffled.slice(0, count);
};

const simulateLikes = async (intensity = 'medium') => {
  const intensityMap = { low: 2, medium: 5, high: 10 };
  const maxLikesPerBot = intensityMap[intensity] || 5;

  const aiBots = await User.find({ isAI: true });
  if (aiBots.length === 0) return { liked: 0, message: 'No AI bots found. Run the seeder first.' };

  const recentPosts = await Post.find()
    .sort({ createdAt: -1 })
    .limit(30);

  if (recentPosts.length === 0) return { liked: 0, message: 'No posts to like' };

  let totalLiked = 0;
  for (const bot of aiBots) {
    const postsToLike = getRandomSubset(recentPosts, maxLikesPerBot);
    for (const post of postsToLike) {
      if (post.author.toString() === bot._id.toString()) continue;
      const alreadyLiked = await Like.findOne({ post: post._id, user: bot._id });
      if (alreadyLiked) continue;
      await Like.create({ post: post._id, user: bot._id });
      await Post.findByIdAndUpdate(post._id, { $inc: { likesCount: 1 } });
      totalLiked++;
    }
  }
  return { liked: totalLiked };
};

const simulateComments = async (intensity = 'medium') => {
  const intensityMap = { low: 1, medium: 3, high: 6 };
  const maxCommentsPerBot = intensityMap[intensity] || 3;

  const aiBots = await User.find({ isAI: true });
  if (aiBots.length === 0) return { commented: 0, message: 'No AI bots found. Run the seeder first.' };

  const recentPosts = await Post.find()
    .sort({ createdAt: -1 })
    .limit(20);

  if (recentPosts.length === 0) return { commented: 0, message: 'No posts to comment on' };

  let totalCommented = 0;
  for (const bot of aiBots) {
    const postsToComment = getRandomSubset(recentPosts, maxCommentsPerBot);
    for (const post of postsToComment) {
      if (post.author.toString() === bot._id.toString()) continue;
      const content = getRandomElement(AI_COMMENT_TEMPLATES);
      await Comment.create({ post: post._id, author: bot._id, content, isAIGenerated: true });
      await Post.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });
      totalCommented++;
    }
  }
  return { commented: totalCommented };
};

const simulatePosts = async (count = 3) => {
  const aiBots = await User.find({ isAI: true });
  if (aiBots.length === 0) return { posted: 0, message: 'No AI bots found. Run the seeder first.' };

  const tags = ['life', 'tech', 'food', 'travel', 'fitness', 'motivation', 'coding', 'art', 'music'];
  let totalPosted = 0;
  const createdPosts = [];

  for (let i = 0; i < count; i++) {
    const bot = getRandomElement(aiBots);
    const content = getRandomElement(AI_POST_TEMPLATES);
    const randomTags = getRandomSubset(tags, 3);

    const post = await Post.create({
      author: bot._id,
      content,
      tags: randomTags,
      isAIGenerated: true,
    });
    await User.findByIdAndUpdate(bot._id, { $inc: { postsCount: 1 } });
    totalPosted++;
    createdPosts.push(post._id);
  }

  return { posted: totalPosted, postIds: createdPosts };
};

const simulateFollows = async () => {
  const aiBots = await User.find({ isAI: true });
  const humanUsers = await User.find({ isAI: false });
  const Follow = require('../models/Follow');

  if (aiBots.length === 0 || humanUsers.length === 0) {
    return { followed: 0, message: 'Not enough users for simulation' };
  }

  let totalFollowed = 0;
  for (const bot of aiBots) {
    const usersToFollow = getRandomSubset(humanUsers, 3);
    for (const user of usersToFollow) {
      const exists = await Follow.findOne({ follower: bot._id, following: user._id });
      if (exists) continue;
      await Follow.create({ follower: bot._id, following: user._id });
      await User.findByIdAndUpdate(bot._id, { $inc: { followingCount: 1 } });
      await User.findByIdAndUpdate(user._id, { $inc: { followersCount: 1 } });
      totalFollowed++;
    }
  }
  return { followed: totalFollowed };
};

const runFullSimulation = async (intensity = 'medium', postCount = 2) => {
  const results = {};
  results.posts = await simulatePosts(postCount);
  results.likes = await simulateLikes(intensity);
  results.comments = await simulateComments(intensity);
  results.follows = await simulateFollows();
  return results;
};

module.exports = { simulateLikes, simulateComments, simulatePosts, simulateFollows, runFullSimulation };
