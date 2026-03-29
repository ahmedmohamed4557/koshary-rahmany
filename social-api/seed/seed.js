require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const Follow = require('../models/Follow');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/social_app';

const ADMIN_USER = {
  username: 'ghoul',
  email: 'admin@koshary-rahmany.com',
  password: '152488+aA',
  displayName: 'Admin',
  bio: 'System Administrator',
  isAdmin: true,
  isAI: false,
};

const HUMAN_USERS = [
  { username: 'alex_dev', email: 'alex@example.com', password: 'password123', displayName: 'Alex Carter', bio: 'Full-stack developer by day, gamer by night 🎮', isAI: false },
  { username: 'sarah_travels', email: 'sarah@example.com', password: 'password123', displayName: 'Sarah Mitchell', bio: 'Wanderlust | 30 countries and counting ✈️', isAI: false },
  { username: 'chef_marco', email: 'marco@example.com', password: 'password123', displayName: 'Marco Ricci', bio: 'Italian chef, food lover, pasta philosopher 🍝', isAI: false },
  { username: 'fitness_jana', email: 'jana@example.com', password: 'password123', displayName: 'Jana Koval', bio: 'CrossFit coach | Health is wealth 💪', isAI: false },
  { username: 'bookworm_riley', email: 'riley@example.com', password: 'password123', displayName: 'Riley Kim', bio: 'Reading 100 books this year. Currently: 67/100 📚', isAI: false },
];

const AI_BOTS = [
  { username: 'ai_techbot', email: 'techbot@ai.com', password: 'aibot_secure_9f2k', displayName: 'TechBot AI', bio: 'Your friendly neighborhood tech enthusiast 🤖', isAI: true, aiPersonality: 'tech-enthusiast' },
  { username: 'ai_positivity', email: 'positivity@ai.com', password: 'aibot_secure_3m8p', displayName: 'PositivityBot', bio: 'Spreading good vibes only ✨', isAI: true, aiPersonality: 'cheerleader' },
  { username: 'ai_curator', email: 'curator@ai.com', password: 'aibot_secure_7x1q', displayName: 'ContentCurator', bio: 'Finding the best content so you don\'t have to 🔍', isAI: true, aiPersonality: 'curator' },
];

const HUMAN_POSTS = [
  { userIndex: 0, content: 'Just shipped a major feature after 2 weeks of grinding. The feeling when it finally works is unmatched. 🚀 #coding #developer #milestone', tags: ['coding', 'developer', 'milestone'] },
  { userIndex: 0, content: 'Hot take: TypeScript makes you a better JavaScript developer, even if you hate it at first. Change my mind. #typescript #webdev', tags: ['typescript', 'webdev'] },
  { userIndex: 1, content: 'Woke up in Kyoto this morning. 30 countries in and Japan still tops my list. The temples, the food, the people... absolutely magical 🏯 #japan #travel #kyoto', tags: ['japan', 'travel', 'kyoto'] },
  { userIndex: 1, content: 'Travel tip: Always learn 5 words in the local language before visiting a country. The smiles you get make it worth it 🌍 #traveltips #culture', tags: ['traveltips', 'culture'] },
  { userIndex: 2, content: 'The secret to perfect pasta: NEVER break it before putting it in the pot. Non si fa! 😤 Also, pasta water is liquid gold, save it. #pasta #cooking #italian', tags: ['pasta', 'cooking', 'italian'] },
  { userIndex: 2, content: 'Sunday sauce (the real Sunday gravy) simmering for 4 hours. My whole apartment smells like Nonna\'s kitchen. Worth every minute. ❤️ #italianfood #cooking', tags: ['italianfood', 'cooking'] },
  { userIndex: 3, content: 'PRed on deadlift today. 6 months of consistent work pays off. For everyone just starting: the results ARE coming. Keep showing up. 🏋️ #fitness #crossfit #PR', tags: ['fitness', 'crossfit'] },
  { userIndex: 3, content: 'Reminder: rest days are not lazy days. They\'re when your body actually gets stronger. Active recovery is real. #fitness #recovery #health', tags: ['fitness', 'recovery', 'health'] },
  { userIndex: 4, content: 'Book 67: Piranesi by Susanna Clarke. I don\'t want to spoil it. Just read it. One of the most original things I\'ve read in years. 📖 #bookreview #piranesi #reading', tags: ['bookreview', 'reading'] },
  { userIndex: 4, content: 'Reading two books at once: one physical, one audiobook during walks. Life hack or absolute chaos? I\'m convinced it\'s both. #reading #books #multitasking', tags: ['reading', 'books'] },
];

const SAMPLE_COMMENTS = [
  "This is so inspiring! Thank you for sharing 🙌",
  "Totally agree! Been thinking the same thing",
  "This made my day! Keep it up 💯",
  "Great content as always!",
  "I needed to read this today",
  "So real and relatable 😂",
  "Amazing! What's the story behind this?",
  "Love your energy! Following for more",
  "This is genuinely helpful, thank you!",
  "First time here and already a fan 👏",
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  console.log('🧹 Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Comment.deleteMany({}),
    Like.deleteMany({}),
    Follow.deleteMany({}),
  ]);

  console.log('👤 Creating admin user...');
  const createdAdmin = await User.create(ADMIN_USER);

  console.log('👤 Creating human users...');
  const createdHumans = await User.insertMany(
    HUMAN_USERS.map(u => ({ ...u }))
  );

  console.log('🤖 Creating AI bot users...');
  const createdBots = await User.insertMany(
    AI_BOTS.map(u => ({ ...u }))
  );

  const allUsers = [...createdHumans, ...createdBots];

  for (const user of allUsers) {
    user.password = await require('bcryptjs').hash(
      HUMAN_USERS.find(u => u.email === user.email)?.password ||
      AI_BOTS.find(u => u.email === user.email)?.password || 'password123',
      10
    );
  }

  console.log('📝 Creating posts...');
  const createdPosts = [];
  for (const postData of HUMAN_POSTS) {
    const author = createdHumans[postData.userIndex];
    const post = await Post.create({
      author: author._id,
      content: postData.content,
      tags: postData.tags,
    });
    await User.findByIdAndUpdate(author._id, { $inc: { postsCount: 1 } });
    createdPosts.push(post);
  }

  console.log('❤️ Creating likes...');
  for (const post of createdPosts) {
    const likers = allUsers
      .filter(u => u._id.toString() !== post.author.toString())
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 5) + 1);

    for (const liker of likers) {
      await Like.create({ post: post._id, user: liker._id });
      await Post.findByIdAndUpdate(post._id, { $inc: { likesCount: 1 } });
    }
  }

  console.log('💬 Creating comments...');
  for (const post of createdPosts) {
    const commenters = allUsers
      .filter(u => u._id.toString() !== post.author.toString())
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 3) + 1);

    for (const commenter of commenters) {
      const content = SAMPLE_COMMENTS[Math.floor(Math.random() * SAMPLE_COMMENTS.length)];
      await Comment.create({ post: post._id, author: commenter._id, content });
      await Post.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });
    }
  }

  console.log('👥 Creating follow relationships...');
  const followPairs = [];
  for (let i = 0; i < createdHumans.length; i++) {
    for (let j = 0; j < createdHumans.length; j++) {
      if (i !== j && Math.random() > 0.4) {
        followPairs.push({ follower: createdHumans[i]._id, following: createdHumans[j]._id });
      }
    }
  }
  for (const bot of createdBots) {
    for (const human of createdHumans) {
      if (Math.random() > 0.3) {
        followPairs.push({ follower: bot._id, following: human._id });
      }
    }
  }

  for (const pair of followPairs) {
    await Follow.create(pair);
    await User.findByIdAndUpdate(pair.follower, { $inc: { followingCount: 1 } });
    await User.findByIdAndUpdate(pair.following, { $inc: { followersCount: 1 } });
  }

  console.log('\n✅ Seed complete!');
  console.log(`   � Admin users: 1`);
  console.log(`   👤 Human users: ${createdHumans.length}`);
  console.log(`   🤖 AI bots: ${createdBots.length}`);
  console.log(`   📝 Posts: ${createdPosts.length}`);
  console.log(`   👥 Follows: ${followPairs.length}`);
  console.log('\n🔑 Admin credentials:');
  console.log(`   📧 ${createdAdmin.email}`);
  console.log(`   👤 ${createdAdmin.username}`);
  console.log(`   🔐 152488+aA`);
  console.log('\n🔑 Test credentials (all passwords: password123)');
  for (const u of HUMAN_USERS) {
    console.log(`   ${u.email} → ${u.username}`);
  }

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
