import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Chip,
  IconButton,
  TextField,
  Divider,
  Alert,
  Skeleton,
  Tooltip,
} from '@mui/material';
import {
  ThumbUp,
  ThumbDown,
  Comment,
  Visibility,
  Reply,
  Edit,
  Delete,
  VisibilityOff,
  CheckCircle,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);

  // Fetch post details
  const { data: postData, isLoading, error } = useQuery({
    queryKey: ['post', id],
    queryFn: async () => {
      const response = await axios.get(`http://localhost:5050/api/posts/${id}`);
      return response.data;
    },
  });

  const post = postData?.post;

  // Mutations
  const voteMutation = useMutation({
    mutationFn: async ({ postId, voteType }) => {
      await axios.post(`http://localhost:5050/api/posts/${postId}/vote`, { voteType });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка голосования');
    },
  });

  const commentVoteMutation = useMutation({
    mutationFn: async ({ postId, commentId, voteType }) => {
      await axios.post(`http://localhost:5050/api/posts/${postId}/comments/${commentId}/vote`, { voteType });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка голосования');
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async ({ postId, content }) => {
      await axios.post(`http://localhost:5050/api/posts/${postId}/comments`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      setCommentText('');
      setReplyingTo(null);
      toast.success('Комментарий добавлен');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка добавления комментария');
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId) => {
      await axios.delete(`http://localhost:5050/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      toast.success('Пост удалён');
      navigate('/admin');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка удаления');
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ postId, isPublished }) => {
      await axios.put(`http://localhost:5050/api/admin/posts/${postId}/moderate`, {
        status: isPublished ? 'approved' : 'rejected',
        note: '',
      });
    },
    onSuccess: () => {
      toast.success('Видимость поста изменена');
      queryClient.invalidateQueries({ queryKey: ['post', id] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка изменения видимости');
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      await axios.put(`http://localhost:5050/api/admin/posts/${id}/moderate`, { status: 'approved', note: '' });
    },
    onSuccess: () => {
      toast.success('Пост одобрен');
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['allPosts'] });
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка одобрения');
    },
  });

  const handleVote = (voteType) => {
    if (!user) {
      navigate('/login');
      return;
    }
    voteMutation.mutate({ postId: id, voteType });
  };

  const handleCommentVote = (commentId, voteType) => {
    if (!user) {
      navigate('/login');
      return;
    }
    commentVoteMutation.mutate({ postId: id, commentId, voteType });
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    addCommentMutation.mutate({ postId: id, content: commentText });
  };

  const getUserVote = () => {
    if (!user || !post) return null;
    if (post.upvotes?.some(vote => vote.user === user.id)) return 'upvote';
    if (post.downvotes?.some(vote => vote.user === user.id)) return 'downvote';
    return null;
  };

  const getCommentVote = (comment) => {
    if (!user) return null;
    if (comment.upvotes?.includes(user.id)) return 'upvote';
    if (comment.downvotes?.includes(user.id)) return 'downvote';
    return null;
  };

  const userVote = getUserVote();

  if (isLoading) {
    return (
      <Box sx={{ width: '100vw', minHeight: 300, bgcolor: 'background.default', px: 0, py: 0 }}>
        <Card sx={{ width: '100vw', minHeight: 300, borderRadius: 0, boxShadow: 0 }}>
          <CardContent sx={{ px: { xs: 1, sm: 3, md: 6 } }}>
            <Skeleton variant="text" width="60%" height={40} />
            <Skeleton variant="text" width="40%" height={20} />
            <Skeleton variant="rectangular" height={200} sx={{ my: 2 }} />
            <Skeleton variant="text" width="80%" />
            <Skeleton variant="text" width="60%" />
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ width: '100vw', minHeight: 100, bgcolor: 'background.default', p: 2 }}>
        <Alert severity="error">
          Ошибка загрузки поста: {error.message}
        </Alert>
      </Box>
    );
  }

  if (!post) {
    return (
      <Box sx={{ width: '100vw', minHeight: 100, bgcolor: 'background.default', p: 2 }}>
        <Alert severity="info">
          Пост не найден
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100vw', minHeight: 300, bgcolor: 'background.default', pb: 4 }}>
      {/* Post Content */}
      <Card sx={{ width: '100%', minHeight: 300, borderRadius: 0, boxShadow: 0, mb: 3, position: 'relative' }}>
        {/* Экшены для админа */}
        {(user?.isAdmin || user?.isModerator) && (
          <Box sx={{ position: 'absolute', top: 16, right: 24, display: 'flex', gap: 1, zIndex: 2 }}>
            <Tooltip title={post.isPublished ? 'Скрыть' : 'Показать'}>
              <IconButton size="small" color={post.isPublished ? 'warning' : 'success'} onClick={() => togglePublishMutation.mutate({ postId: post._id, isPublished: !post.isPublished })}>
                {post.isPublished ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Редактировать">
              <IconButton size="small" color="primary" onClick={() => toast('Реализуй модалку редактирования!')}>
                <Edit />
              </IconButton>
            </Tooltip>
            <Tooltip title="Удалить">
              <IconButton size="small" color="error" onClick={() => { if (window.confirm('Удалить пост?')) deletePostMutation.mutate(post._id); }}>
                <Delete />
              </IconButton>
            </Tooltip>
            {user?.isAdmin || user?.isModerator && post.moderationStatus === 'pending' && (
              <Tooltip title="Одобрить пост">
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<CheckCircle />}
                  sx={{ ml: 2 }}
                  onClick={() => approveMutation.mutate()}
                  disabled={approveMutation.isLoading}
                >
                  Одобрить
                </Button>
              </Tooltip>
            )}
          </Box>
        )}
        <CardContent sx={{ px: { xs: 1, sm: 3, md: 6 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Avatar
              src={post.author?.avatar}
              alt={post.author?.username}
              sx={{ width: 40, height: 40, mr: 2 }}
            >
              {post.author?.username?.charAt(0).toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" component="span">
                {post.author?.username}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: ru })}
              </Typography>
            </Box>
            <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
              <Chip label={post.category} size="small" color="primary" variant="outlined" />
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

          <Typography variant="h4" component="h1" gutterBottom>
            {post.title}
          </Typography>

          <Typography variant="body1" sx={{ mb: 3, whiteSpace: 'pre-wrap' }}>
            {post.content}
          </Typography>

          {post.tags && post.tags.length > 0 && (
            <Box sx={{ mb: 3, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {post.tags.map((tag, index) => (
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

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton
                onClick={() => handleVote(userVote === 'upvote' ? 'remove' : 'upvote')}
                color={userVote === 'upvote' ? 'primary' : 'default'}
              >
                <ThumbUp />
              </IconButton>
              <Typography variant="h6" sx={{ minWidth: 30, textAlign: 'center' }}>
                {post.voteCount || 0}
              </Typography>
              <IconButton
                onClick={() => handleVote(userVote === 'downvote' ? 'remove' : 'downvote')}
                color={userVote === 'downvote' ? 'error' : 'default'}
              >
                <ThumbDown />
              </IconButton>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Comment />
                <Typography variant="body2">{post.commentCount || 0}</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Visibility />
                <Typography variant="body2">{post.views || 0}</Typography>
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Comments Section */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Комментарии ({post.commentCount || 0})
          </Typography>

          {post.isLocked && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Комментарии заблокированы
            </Alert>
          )}

          {/* Add Comment */}
          {!post.isLocked && (
            <Box sx={{ mb: 3 }}>
              <TextField
                fullWidth
                multiline
                rows={3}
                placeholder="Написать комментарий..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                disabled={!user}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  {commentText.length}/2000 символов
                </Typography>
                <Button
                  variant="contained"
                  onClick={handleAddComment}
                  disabled={!commentText.trim() || !user}
                >
                  Отправить
                </Button>
              </Box>
            </Box>
          )}

          <Divider sx={{ mb: 2 }} />

          {/* Comments List */}
          {post.comments && post.comments.length > 0 ? (
            post.comments.map((comment) => {
              const commentVote = getCommentVote(comment);
              return (
                <Box key={comment._id} sx={{ mb: 2, pl: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Avatar
                      src={comment.author?.avatar}
                      alt={comment.author?.username}
                      sx={{ width: 32, height: 32, mt: 0.5 }}
                    >
                      {comment.author?.username?.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography variant="subtitle2">
                          {comment.author?.username}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ru })}
                        </Typography>
                        {comment.isEdited && (
                          <Chip label="ред." size="small" variant="outlined" />
                        )}
                      </Box>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        {comment.content}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleCommentVote(comment._id, commentVote === 'upvote' ? 'remove' : 'upvote')}
                          color={commentVote === 'upvote' ? 'primary' : 'default'}
                        >
                          <ThumbUp fontSize="small" />
                        </IconButton>
                        <Typography variant="body2" sx={{ minWidth: 20, textAlign: 'center' }}>
                          {comment.upvotes?.length - comment.downvotes?.length || 0}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => handleCommentVote(comment._id, commentVote === 'downvote' ? 'remove' : 'downvote')}
                          color={commentVote === 'downvote' ? 'error' : 'default'}
                        >
                          <ThumbDown fontSize="small" />
                        </IconButton>
                        <Button
                          size="small"
                          startIcon={<Reply />}
                          onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                        >
                          Ответить
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              );
            })
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              Пока нет комментариев. Будьте первым!
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default PostDetail; 