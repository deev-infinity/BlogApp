import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Post from '../models/Post.js';
import User from '../models/User.js';

dotenv.config();

const categories = [
  'technology',
  'science',
  'entertainment',
  'news',
  'lifestyle',
  'other',
];

const sampleContent = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam.',
  'Suspendisse potenti. Sed dignissim lacinia nunc. Curabitur tortor. Pellentesque nibh.',
  'Aenean quam. In scelerisque sem at dolor. Maecenas mattis. Sed convallis tristique sem.',
  'Proin ut ligula vel nunc egestas porttitor. Morbi lectus risus, iaculis vel, suscipit quis, luctus non, massa.',
  'Fusce ac turpis quis ligula lacinia aliquet. Mauris ipsum. Nulla metus metus, ullamcorper vel, tincidunt sed, euismod in, nibh.',
  'Quisque volutpat condimentum velit. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos.'
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/blog-app');

  // Найти или создать тестового пользователя
  let user = await User.findOne({ email: 'testuser@example.com' });
  if (!user) {
    user = await User.create({
      username: 'testuser',
      email: 'testuser@example.com',
      password: 'testpassword',
      avatar: '',
      bio: 'Тестовый пользователь для генерации постов',
      role: 'user',
      karma: 0,
    });
  }

  // Удалить все старые посты
  await Post.deleteMany({});

  // Сгенерировать 100 постов
  const posts = [];
  for (let i = 1; i <= 100; i++) {
    const category = categories[i % categories.length];
    posts.push({
      title: `Тестовый пост #${i} (${category})`,
      content: sampleContent[i % sampleContent.length],
      author: user._id,
      tags: [category, 'тест', `tag${i % 10}`],
      category,
      isPublished: true,
      isModerated: true,
      moderationStatus: 'approved',
      views: Math.floor(Math.random() * 1000),
      createdAt: new Date(Date.now() - i * 1000 * 60 * 60),
      updatedAt: new Date(Date.now() - i * 1000 * 60 * 60),
    });
  }
  await Post.insertMany(posts);
  console.log('100 тестовых постов успешно добавлены!');
  await mongoose.disconnect();
}

seed().catch(e => { console.error(e); process.exit(1); }); 