import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Chip,
  Avatar,
  Box,
  IconButton,
} from '@mui/material';
import {
  ThumbUp,
  ThumbDown,
  Comment,
  Visibility,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useAuth } from '../contexts/AuthContext';

const PostCard = ({ post, onVote }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleVote = async (voteType) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (onVote) {
      await onVote(post._id, voteType);
    }
  };

  const getUserVote = () => {
    if (!user) return null;
    if (post.upvotes?.some(vote => vote.user === user.id)) return 'upvote';
    if (post.downvotes?.some(vote => vote.user === user.id)) return 'downvote';
    return null;
  };

  const userVote = getUserVote();

  return (
    <Card sx={{ mb: 2, position: 'relative' }}>
      {post.isSticky && (
        <Chip
          label="Закреплено"
          color="primary"
          size="small"
          sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
        />
      )}
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar
            src={post.author?.avatar}
            alt={post.author?.username}
            sx={{ width: 32, height: 32, mr: 1 }}
          >
            {post.author?.username?.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="subtitle2" component="span">
              {post.author?.username}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: ru })}
            </Typography>
          </Box>
          <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
            <Chip
              label={post.category}
              size="small"
              color="primary"
              variant="outlined"
            />
            {post.author?.karma && (
              <Chip
                label={`${post.author.karma} карма`}
                size="small"
                color={post.author.karma > 0 ? 'success' : 'error'}
                variant="outlined"
              />
            )}
          </Box>
        </Box>

        <Typography
          variant="h6"
          component="h2"
          sx={{
            mb: 1,
            cursor: 'pointer',
            '&:hover': { color: 'primary.main' },
          }}
          onClick={() => navigate(`/post/${post._id}`)}
        >
          {post.title}
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mb: 2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {post.content}
        </Typography>

        {post.tags && post.tags.length > 0 && (
          <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {post.tags.slice(0, 5).map((tag, index) => (
              <Chip
                key={index}
                label={`#${tag}`}
                size="small"
                variant="outlined"
                onClick={() => navigate(`/?tag=${tag}`)}
                sx={{ cursor: 'pointer' }}
              />
            ))}
          </Box>
        )}
      </CardContent>

      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            size="small"
            onClick={() => handleVote(userVote === 'upvote' ? 'remove' : 'upvote')}
            color={userVote === 'upvote' ? 'primary' : 'default'}
          >
            <ThumbUp fontSize="small" />
          </IconButton>
          <Typography variant="body2" sx={{ minWidth: 20, textAlign: 'center' }}>
            {post.voteCount || 0}
          </Typography>
          <IconButton
            size="small"
            onClick={() => handleVote(userVote === 'downvote' ? 'remove' : 'downvote')}
            color={userVote === 'downvote' ? 'error' : 'default'}
          >
            <ThumbDown fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Comment fontSize="small" />
            <Typography variant="body2">{post.commentCount || 0}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Visibility fontSize="small" />
            <Typography variant="body2">{post.views || 0}</Typography>
          </Box>
        </Box>
      </CardActions>
    </Card>
  );
};

export default PostCard; 