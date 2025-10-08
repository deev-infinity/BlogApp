import express from 'express';
import { body, validationResult } from 'express-validator';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { auth, requireModerator, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get dashboard stats
router.get('/stats', auth, requireModerator, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    const pendingPosts = await Post.countDocuments({ moderationStatus: 'pending' });
    const bannedUsers = await User.countDocuments({ isBanned: true });

    // Get recent activity
    const recentPosts = await Post.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('author', 'username');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('username email role createdAt');

    res.json({
      stats: {
        totalUsers,
        totalPosts,
        pendingPosts,
        bannedUsers
      },
      recentActivity: {
        posts: recentPosts,
        users: recentUsers
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get posts for moderation
router.get('/posts/moderation', auth, requireModerator, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || 'pending';

    const filter = {};
    if (status !== 'all') {
      filter.moderationStatus = status;
    }

    const posts = await Post.find(filter)
      .populate('author', 'username email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Post.countDocuments(filter);

    res.json({
      posts,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get moderation posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Moderate post
router.put('/posts/:id/moderate', auth, requireModerator, [
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Invalid moderation status'),
  body('note')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Note must be less than 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, note } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.moderationStatus = status;
    post.moderationNote = note || '';
    post.isModerated = true;
    post.isPublished = status === 'approved';

    await post.save();

    res.json({
      message: 'Post moderated successfully',
      post
    });
  } catch (error) {
    console.error('Moderate post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users (admin only)
router.get('/users', auth, requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const role = req.query.role;
    const isBanned = req.query.isBanned;

    const filter = {};
    if (role) filter.role = role;
    if (isBanned !== undefined) filter.isBanned = isBanned === 'true';

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user role (admin only)
router.put('/users/:id/role', auth, requireAdmin, [
  body('role')
    .isIn(['user', 'moderator', 'admin'])
    .withMessage('Invalid role')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from changing their own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot change your own role' });
    }

    user.role = role;
    await user.save();

    res.json({
      message: 'User role updated successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Ban/unban user (moderator+)
router.put('/users/:id/ban', auth, requireModerator, [
  body('isBanned')
    .isBoolean()
    .withMessage('isBanned must be a boolean'),
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason must be less than 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { isBanned, reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent moderators from banning admins
    if (req.user.role === 'moderator' && user.role === 'admin') {
      return res.status(403).json({ message: 'Moderators cannot ban admins' });
    }

    // Prevent banning yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot ban yourself' });
    }

    user.isBanned = isBanned;
    user.banReason = reason || '';

    await user.save();

    res.json({
      message: `User ${isBanned ? 'banned' : 'unbanned'} successfully`,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isBanned: user.isBanned,
        banReason: user.banReason
      }
    });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete post (moderator+)
router.delete('/posts/:id', auth, requireModerator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    await Post.findByIdAndDelete(req.params.id);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Lock/unlock post comments (moderator+)
router.put('/posts/:id/lock', auth, requireModerator, [
  body('isLocked')
    .isBoolean()
    .withMessage('isLocked must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { isLocked } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.isLocked = isLocked;
    await post.save();

    res.json({
      message: `Comments ${isLocked ? 'locked' : 'unlocked'} successfully`,
      post: {
        id: post._id,
        title: post.title,
        isLocked: post.isLocked
      }
    });
  } catch (error) {
    console.error('Lock post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Make post sticky (moderator+)
router.put('/posts/:id/sticky', auth, requireModerator, [
  body('isSticky')
    .isBoolean()
    .withMessage('isSticky must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { isSticky } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.isSticky = isSticky;
    await post.save();

    res.json({
      message: `Post ${isSticky ? 'made sticky' : 'unsticked'} successfully`,
      post: {
        id: post._id,
        title: post.title,
        isSticky: post.isSticky
      }
    });
  } catch (error) {
    console.error('Sticky post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Edit post (moderator+)
router.put('/posts/:id/edit', auth, requireModerator, [
  body('title').optional().isLength({ min: 1, max: 300 }).withMessage('Title is required and must be less than 300 characters'),
  body('content').optional().isLength({ min: 1, max: 10000 }).withMessage('Content is required and must be less than 10000 characters'),
  body('category').optional().isIn(['technology', 'science', 'entertainment', 'news', 'lifestyle', 'other']).withMessage('Invalid category'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with up to 10 items'),
  body('tags.*').optional().isString().isLength({ max: 50 }).withMessage('Each tag must be a string up to 50 characters'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { title, content, category, tags } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (category !== undefined) post.category = category;
    if (tags !== undefined) post.tags = tags;
    await post.save();
    res.json({ message: 'Post updated successfully', post });
  } catch (error) {
    console.error('Edit post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all posts (admin only)
router.get('/posts/all', auth, requireModerator, async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('author', 'username email role')
      .sort({ createdAt: -1 });
    res.json({ posts });
  } catch (error) {
    console.error('Get all posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router; 