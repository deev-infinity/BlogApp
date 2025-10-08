import React, { useState } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Avatar,
  Chip,
  Button,
  Pagination,
  Skeleton,
  Alert,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  TextField,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import axios from 'axios';
import PostCard from '../components/PostCard';
import { useAuth } from '../contexts/AuthContext';
import { Lock, LockOpen, Delete, Edit, Visibility, VisibilityOff, CheckCircle, HourglassEmpty } from '@mui/icons-material';
import toast from 'react-hot-toast';

const UserProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { user: currentUser } = useAuth();
  const [banDialog, setBanDialog] = useState({ open: false, isBanned: false, reason: '' });
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [chatText, setChatText] = useState('');
  const queryClient = useQueryClient();

  // Fetch user profile
  const { data: userData, isLoading: loadingUser, error: userError } = useQuery({
    queryKey: ['user', username],
    queryFn: async () => {
      const response = await axios.get(`http://localhost:5050/api/users/${username}`);
      return response.data;
    },
  });

  // Fetch user's posts
  const { data: postsData, isLoading: loadingPosts } = useQuery({
    queryKey: ['userPosts', username, page],
    queryFn: async () => {
      const response = await axios.get(`http://localhost:5050/api/users/${username}/posts?page=${page}&limit=10`);
      return response.data;
    },
  });

  // Получение сообщений (чат)
  const user = userData?.user;
  const chatEnabled = currentUser && user && currentUser.id !== user?._id && !!user?._id;
  const { data: chatData, isLoading: chatLoading } = useQuery({
    queryKey: user?._id ? ['chat', user._id] : [],
    queryFn: async () => {
      if (!user?._id) return { messages: [] };
      const res = await axios.get(`http://localhost:5050/api/messages/${user._id}`);
      return res.data;
    },
    enabled: chatEnabled,
    refetchInterval: chatEnabled ? 10000 : false, // 10 секунд
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text) => {
      if (!user?._id) return;
      await axios.post(`http://localhost:5050/api/messages/${user._id}`, { text });
    },
    onSuccess: () => {
      setChatText('');
      if (user?._id) queryClient.invalidateQueries({ queryKey: ['chat', user._id] });
    },
  });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendMessageMutation.mutate(chatText.trim());
  };

  const posts = postsData?.posts || [];
  const pagination = postsData?.pagination;

  if (loadingUser) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Skeleton variant="circular" width={120} height={120} sx={{ mr: 3 }} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" height={40} />
                <Skeleton variant="text" width="40%" height={20} />
                <Skeleton variant="text" width="80%" height={20} />
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (userError) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Пользователь не найден
        </Alert>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="info">
          Пользователь не найден
        </Alert>
      </Container>
    );
  }

  // Функция блокировки
  const handleBanUser = async (isBanned, reason = '') => {
    setLoadingAction(true);
    try {
      await axios.put(`http://localhost:5050/api/admin/users/${user._id}/ban`, { isBanned, reason });
      window.location.reload();
    } catch (e) {
      alert(e.response?.data?.message || 'Ошибка');
    } finally {
      setLoadingAction(false);
    }
  };

  // Функция удаления
  const handleDeleteUser = async () => {
    setLoadingAction(true);
    try {
      await axios.delete(`http://localhost:5050/api/admin/users/${user._id}`);
      window.location.href = '/admin';
    } catch (e) {
      alert(e.response?.data?.message || 'Ошибка');
    } finally {
      setLoadingAction(false);
    }
  };

  const approvePost = async (postId) => {
    await axios.put(`http://localhost:5050/api/admin/posts/${postId}/moderate`, { status: 'approved', note: '' });
  };

  const setPendingPost = async (postId) => {
    await axios.put(`http://localhost:5050/api/admin/posts/${postId}/moderate`, { status: 'pending', note: '' });
  };

  const deletePost = async (postId) => {
    await axios.delete(`http://localhost:5050/api/admin/posts/${postId}`);
  };

  return (
    <Box sx={{ width: '100vw', minHeight: '100vh', bgcolor: 'background.default', px: 0, py: 0 }}>
      {/* User Profile Card */}
      <Card sx={{ mb: 4, maxWidth: '100vw', borderRadius: 0, boxShadow: 0 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 3 }}>
            <Avatar
              src={user.avatar}
              alt={user.username}
              sx={{ width: 120, height: 120 }}
            >
              {user.username?.charAt(0).toUpperCase()}
            </Avatar>
            
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" gutterBottom>
                {user.username}
              </Typography>
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Chip
                  label={`${user.karma} карма`}
                  color={user.karma > 0 ? 'success' : user.karma < 0 ? 'error' : 'default'}
                  variant="outlined"
                />
                <Chip
                  label={user.role}
                  color={
                    user.role === 'admin' ? 'error' :
                    user.role === 'moderator' ? 'warning' : 'default'
                  }
                  variant="outlined"
                />
                {user.isVerified && (
                  <Chip
                    label="Проверенный"
                    color="primary"
                    size="small"
                  />
                )}
              </Box>

              {user.bio && (
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {user.bio}
                </Typography>
              )}

              <Typography variant="body2" color="text.secondary">
                На сайте с {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: ru })}
              </Typography>

              {user.isBanned && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  Пользователь заблокирован
                  {user.banReason && `: ${user.banReason}`}
                </Alert>
              )}

              {(currentUser?.isAdmin || currentUser?.isModerator) && (
                <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                  <Tooltip title={user.isBanned ? 'Разблокировать' : 'Заблокировать'}>
                    <IconButton color={user.isBanned ? 'success' : 'error'} onClick={() => setBanDialog({ open: true, isBanned: !user.isBanned, reason: '' })}>
                      {user.isBanned ? <LockOpen /> : <Lock />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Удалить пользователя">
                    <IconButton color="error" onClick={() => setDeleteDialog(true)}>
                      <Delete />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* User's Posts */}
      <Typography variant="h5" gutterBottom>
        Посты пользователя
      </Typography>

      {loadingPosts ? (
        Array.from(new Array(3)).map((_, index) => (
          <Card key={index} sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Skeleton variant="circular" width={32} height={32} sx={{ mr: 1 }} />
                <Box>
                  <Skeleton variant="text" width={120} />
                  <Skeleton variant="text" width={80} />
                </Box>
              </Box>
              <Skeleton variant="text" width="80%" />
              <Skeleton variant="text" width="60%" />
              <Skeleton variant="text" width="40%" />
            </CardContent>
          </Card>
        ))
      ) : posts.length > 0 ? (
        <>
          {posts.map((post) => (
            <Box key={post._id} sx={{ position: 'relative', mb: 2 }}>
              <PostCard post={post} />
              {(currentUser?.isAdmin || currentUser?.isModerator) && (
                <Box sx={{ position: 'absolute', top: 12, right: 24, display: 'flex', gap: 1, zIndex: 2 }}>
                  {/* Одобрить (если pending) */}
                  {post.moderationStatus === 'pending' && (
                    <Tooltip title="Одобрить пост">
                      <IconButton color="success" onClick={async () => {
                        try {
                          await approvePost(post._id);
                          toast.success('Пост одобрен');
                          queryClient.invalidateQueries({ queryKey: ['userPosts', username, page] });
                        } catch (e) { toast.error('Ошибка одобрения'); }
                      }}>
                        <CheckCircle />
                      </IconButton>
                    </Tooltip>
                  )}
                  {/* В ожидание (если approved) */}
                  {post.moderationStatus === 'approved' && (
                    <Tooltip title="Вернуть в ожидание">
                      <IconButton color="warning" onClick={async () => {
                        try {
                          await setPendingPost(post._id);
                          toast.success('Пост переведен в ожидание');
                          queryClient.invalidateQueries({ queryKey: ['userPosts', username, page] });
                        } catch (e) { toast.error('Ошибка'); }
                      }}>
                        <HourglassEmpty />
                      </IconButton>
                    </Tooltip>
                  )}
                  {/* Удалить */}
                  <Tooltip title="Удалить пост">
                    <IconButton color="error" onClick={async () => {
                      if (window.confirm('Удалить пост?')) {
                        try {
                          await deletePost(post._id);
                          toast.success('Пост удален');
                          queryClient.invalidateQueries({ queryKey: ['userPosts', username, page] });
                        } catch (e) { toast.error('Ошибка удаления'); }
                      }
                    }}>
                      <Delete />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
          ))}
          
          {pagination && pagination.total > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={pagination.total}
                page={page}
                onChange={(e, value) => setPage(value)}
                color="primary"
              />
            </Box>
          )}
        </>
      ) : (
        <Card>
          <CardContent>
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              У пользователя пока нет постов
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Чат с пользователем */}
      {chatEnabled && (
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Чат с {user.username}</Typography>
            <Box sx={{ maxHeight: 300, overflowY: 'auto', mb: 2, bgcolor: '#f7f7f7', p: 2, borderRadius: 2 }}>
              {chatLoading ? (
                <Typography color="text.secondary">Загрузка сообщений...</Typography>
              ) : chatData?.messages?.length ? (
                chatData.messages.map((msg) => (
                  <Box key={msg._id} sx={{ mb: 1, display: 'flex', flexDirection: currentUser.id === msg.sender._id ? 'row-reverse' : 'row', alignItems: 'flex-end' }}>
                    <Avatar src={msg.sender.avatar} alt={msg.sender.username} sx={{ width: 28, height: 28, ml: 1, mr: 1 }} />
                    <Box sx={{ bgcolor: currentUser.id === msg.sender._id ? '#1976d2' : '#e0e0e0', color: currentUser.id === msg.sender._id ? '#fff' : '#222', px: 2, py: 1, borderRadius: 2, maxWidth: 320 }}>
                      <Typography variant="body2">{msg.text}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'right' }}>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Typography>
                    </Box>
                  </Box>
                ))
              ) : (
                <Typography color="text.secondary">Нет сообщений</Typography>
              )}
            </Box>
            <Box component="form" onSubmit={handleSendMessage} sx={{ display: 'flex', gap: 1 }}>
              <TextField
                value={chatText}
                onChange={e => setChatText(e.target.value)}
                placeholder="Введите сообщение..."
                size="small"
                fullWidth
                disabled={sendMessageMutation.isLoading}
              />
              <Button type="submit" variant="contained" disabled={sendMessageMutation.isLoading || !chatText.trim()}>
                Отправить
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Модалка блокировки */}
      <Dialog open={banDialog.open} onClose={() => setBanDialog({ open: false, isBanned: false, reason: '' })}>
        <DialogTitle>{banDialog.isBanned ? 'Заблокировать пользователя' : 'Разблокировать пользователя'}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            {banDialog.isBanned
              ? `Вы уверены, что хотите заблокировать пользователя ${user.username}?`
              : `Вы уверены, что хотите разблокировать пользователя ${user.username}?`}
          </Typography>
          {banDialog.isBanned && (
            <TextField
              autoFocus
              margin="dense"
              label="Причина блокировки (необязательно)"
              type="text"
              fullWidth
              value={banDialog.reason}
              onChange={e => setBanDialog(prev => ({ ...prev, reason: e.target.value }))}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBanDialog({ open: false, isBanned: false, reason: '' })}>
            Отмена
          </Button>
          <Button
            color={banDialog.isBanned ? 'error' : 'success'}
            onClick={() => handleBanUser(banDialog.isBanned, banDialog.reason)}
            variant="contained"
            disabled={loadingAction}
          >
            {banDialog.isBanned ? 'Заблокировать' : 'Разблокировать'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Модалка удаления */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Удалить пользователя</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Вы уверены, что хотите удалить пользователя {user.username}? Это действие необратимо.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>
            Отмена
          </Button>
          <Button color="error" variant="contained" onClick={handleDeleteUser} disabled={loadingAction}>
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserProfile; 