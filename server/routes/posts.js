import express from 'express';
import { body, validationResult } from 'express-validator';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { auth, requireModerator } from '../middleware/auth.js';

const router = express.Router();

// Get all posts (with pagination and filtering)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const category = req.query.category;
    const tag = req.query.tag;
    const sort = req.query.sort || 'newest'; // newest, popular, trending

    const filter = { isPublished: true };
    if (category) filter.category = category;
    if (tag) filter.tags = tag;

    let sortOption = {};
    switch (sort) {
      case 'popular':
        sortOption = { voteCount: -1, createdAt: -1 };
        break;
      case 'trending':
        sortOption = { views: -1, createdAt: -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    const posts = await Post.find(filter)
      .populate('author', 'username avatar karma')
      .sort(sortOption)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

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
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single post
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar karma bio')
      .populate('comments.author', 'username avatar karma')
      .populate('upvotes.user', 'username')
      .populate('downvotes.user', 'username');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Increment views
    post.views += 1;
    await post.save();

    res.json({ post });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create post
router.post('/', auth, [
  body('title')
    .isLength({ min: 1, max: 300 })
    .withMessage('Title must be between 1 and 300 characters'),
  body('content')
    .isLength({ min: 1, max: 10000 })
    .withMessage('Content must be between 1 and 10000 characters'),
  body('category')
    .isIn(['technology', 'science', 'entertainment', 'news', 'lifestyle', 'other'])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 tags allowed')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, content, category, tags, images } = req.body;

    const post = new Post({
      title,
      content,
      category,
      tags: tags || [],
      images: images || [],
      author: req.user._id
    });

    await post.save();

    // Populate author info
    await post.populate('author', 'username avatar karma');

    res.status(201).json({
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update post
router.put('/:id', auth, [
  body('title')
    .optional()
    .isLength({ min: 1, max: 300 })
    .withMessage('Title must be between 1 and 300 characters'),
  body('content')
    .optional()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Content must be between 1 and 10000 characters'),
  body('category')
    .optional()
    .isIn(['technology', 'science', 'entertainment', 'news', 'lifestyle', 'other'])
    .withMessage('Invalid category')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is author or moderator
    if (post.author.toString() !== req.user._id.toString() && req.user.role === 'user') {
      return res.status(403).json({ message: 'Not authorized to edit this post' });
    }

    const updates = req.body;
    Object.assign(post, updates);
    await post.save();

    await post.populate('author', 'username avatar karma');

    res.json({
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete post
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is author or moderator
    if (post.author.toString() !== req.user._id.toString() && req.user.role === 'user') {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await Post.findByIdAndDelete(req.params.id);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Vote on post
router.post('/:id/vote', auth, [
  body('voteType')
    .isIn(['upvote', 'downvote', 'remove'])
    .withMessage('Invalid vote type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { voteType } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id;

    // Remove existing votes
    post.upvotes = post.upvotes.filter(vote => vote.user.toString() !== userId.toString());
    post.downvotes = post.downvotes.filter(vote => vote.user.toString() !== userId.toString());

    // Add new vote if not removing
    if (voteType !== 'remove') {
      const voteData = { user: userId, createdAt: new Date() };
      if (voteType === 'upvote') {
        post.upvotes.push(voteData);
      } else if (voteType === 'downvote') {
        post.downvotes.push(voteData);
      }
    }

    await post.save();

    res.json({
      message: 'Vote updated successfully',
      voteCount: post.voteCount,
      userVote: voteType === 'remove' ? null : voteType
    });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add comment
router.post('/:id/comments', auth, [
  body('content')
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment must be between 1 and 2000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.isLocked) {
      return res.status(403).json({ message: 'Comments are locked on this post' });
    }

    const comment = {
      author: req.user._id,
      content: req.body.content,
      createdAt: new Date()
    };

    post.comments.push(comment);
    await post.save();

    // Populate comment author
    await post.populate('comments.author', 'username avatar karma');

    const newComment = post.comments[post.comments.length - 1];

    res.status(201).json({
      message: 'Comment added successfully',
      comment: newComment
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Vote on comment
router.post('/:postId/comments/:commentId/vote', auth, [
  body('voteType')
    .isIn(['upvote', 'downvote', 'remove'])
    .withMessage('Invalid vote type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { voteType } = req.body;
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id;

    // Remove existing votes
    comment.upvotes = comment.upvotes.filter(id => id.toString() !== userId.toString());
    comment.downvotes = comment.downvotes.filter(id => id.toString() !== userId.toString());

    // Add new vote if not removing
    if (voteType !== 'remove') {
      if (voteType === 'upvote') {
        comment.upvotes.push(userId);
      } else if (voteType === 'downvote') {
        comment.downvotes.push(userId);
      }
    }

    await post.save();

    res.json({
      message: 'Comment vote updated successfully',
      upvotes: comment.upvotes.length,
      downvotes: comment.downvotes.length
    });
  } catch (error) {
    console.error('Comment vote error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router; 