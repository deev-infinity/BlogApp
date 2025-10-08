import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Получить все сообщения между текущим пользователем и другим
router.get('/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, recipient: userId },
        { sender: userId, recipient: req.user._id }
      ]
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'username avatar')
      .populate('recipient', 'username avatar');
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Отправить сообщение
router.post('/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Текст сообщения обязателен' });
    }
    const recipient = await User.findById(userId);
    if (!recipient) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }
    const message = await Message.create({
      sender: req.user._id,
      recipient: userId,
      text: text.trim()
    });
    await message.populate('sender', 'username avatar');
    await message.populate('recipient', 'username avatar');
    res.status(201).json({ message });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Получить список диалогов (уникальные пользователи, с кем был чат)
router.get('/', auth, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user._id },
        { recipient: req.user._id }
      ]
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'username avatar')
      .populate('recipient', 'username avatar');
    // Собираем уникальные диалоги
    const dialogs = {};
    messages.forEach(msg => {
      const other = msg.sender._id.equals(req.user._id) ? msg.recipient : msg.sender;
      if (!dialogs[other._id]) {
        dialogs[other._id] = {
          user: other,
          lastMessage: msg
        };
      }
    });
    res.json({ dialogs: Object.values(dialogs) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router; 