import React, { useState } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Dashboard,
  People,
  Article,
  Flag,
  CheckCircle,
  Cancel,
  Delete,
  Lock,
  LockOpen,
  PushPin,
  PushPinOutlined,
  Edit,
  VisibilityOff,
  Visibility,
  Undo,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [moderationDialog, setModerationDialog] = useState({ open: false, post: null });
  const [userDialog, setUserDialog] = useState({ open: false, user: null });
  const [editDialog, setEditDialog] = useState({ open: false, post: null });
  const [banDialog, setBanDialog] = useState({ open: false, user: null, isBanned: false, reason: '' });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch dashboard stats
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['adminStats'],
    queryFn: async () => {
      const response = await axios.get('http://localhost:5050/api/admin/stats');
      return response.data;
    },
  });

  // Fetch posts for moderation
  const { data: moderationPosts, isLoading: loadingPosts } = useQuery({
    queryKey: ['moderationPosts', activeTab],
    queryFn: async () => {
      const response = await axios.get('http://localhost:5050/api/admin/posts/moderation');
      return response.data;
    },
  });

  // Fetch users (admin only)
  const { data: users, isLoading: loadingUsers } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const response = await axios.get('http://localhost:5050/api/admin/users');
      return response.data;
    },
    enabled: user?.role === 'admin',
  });

  // Получение всех постов для вкладки "Все посты"
  const { data: allPosts, isLoading: loadingAllPosts } = useQuery({
    queryKey: ['allPosts'],
    queryFn: async () => {
      const response = await axios.get('http://localhost:5050/api/admin/posts/all');
      return response.data;
    },
    enabled: activeTab === 0,
  });

  // Mutations
  const moderatePostMutation = useMutation({
    mutationFn: async ({ postId, status, note }) => {
      await axios.put(`http://localhost:5050/api/admin/posts/${postId}/moderate`, {
        status,
        note,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      toast.success('Пост промодерирован');
      setModerationDialog({ open: false, post: null });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка модерации');
    },
  });

  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }) => {
      await axios.put(`http://localhost:5050/api/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      toast.success('Роль пользователя обновлена');
      setUserDialog({ open: false, user: null });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка обновления роли');
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ userId, isBanned, reason }) => {
      await axios.put(`http://localhost:5050/api/admin/users/${userId}/ban`, {
        isBanned,
        reason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      toast.success('Статус пользователя обновлен');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка обновления статуса');
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId) => {
      await axios.delete(`http://localhost:5050/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      toast.success('Пост удален');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка удаления поста');
    },
  });

  const lockPostMutation = useMutation({
    mutationFn: async ({ postId, isLocked }) => {
      await axios.put(`http://localhost:5050/api/admin/posts/${postId}/lock`, { isLocked });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      toast.success('Комментарии заблокированы/разблокированы');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка блокировки');
    },
  });

  const stickyPostMutation = useMutation({
    mutationFn: async ({ postId, isSticky }) => {
      await axios.put(`http://localhost:5050/api/admin/posts/${postId}/sticky`, { isSticky });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      toast.success('Пост закреплен/откреплен');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка закрепления');
    },
  });

  const editPostMutation = useMutation({
    mutationFn: async ({ postId, data }) => {
      await axios.put(`http://localhost:5050/api/admin/posts/${postId}/edit`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      toast.success('Пост обновлен');
      setEditDialog({ open: false, post: null });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка редактирования');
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
      queryClient.invalidateQueries({ queryKey: ['moderationPosts'] });
      toast.success('Видимость поста изменена');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Ошибка изменения видимости');
    },
  });

  const handleModeratePost = (post, status, note = '') => {
    moderatePostMutation.mutate({ postId: post._id, status, note });
  };

  const handleUpdateUserRole = (userId, role) => {
    updateUserRoleMutation.mutate({ userId, role });
  };

  const handleBanUser = (userId, isBanned, reason = '') => {
    banUserMutation.mutate({ userId, isBanned, reason });
  };

  const handleDeletePost = (postId) => {
    if (window.confirm('Вы уверены, что хотите удалить этот пост?')) {
      deletePostMutation.mutate(postId, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['allPosts'] });
        }
      });
    }
  };

  const handleLockPost = (postId, isLocked) => {
    lockPostMutation.mutate({ postId, isLocked });
  };

  const handleStickyPost = (postId, isSticky) => {
    stickyPostMutation.mutate({ postId, isSticky });
  };

  const handleEditPost = (post) => {
    setEditDialog({ open: true, post });
  };

  const handleSaveEdit = (fields) => {
    editPostMutation.mutate({ postId: editDialog.post._id, data: fields }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['allPosts'] });
      }
    });
  };

  const handleTogglePublish = (post) => {
    togglePublishMutation.mutate({ postId: post._id, isPublished: !post.isPublished });
  };

  console.log('allPosts:', allPosts);

  if (loadingStats || loadingPosts || loadingUsers || loadingAllPosts) {
    return null;
  }
  if (!user || (!user.isModerator && user.role !== 'admin')) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          У вас нет доступа к админ-панели
        </Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ width: '100vw', minHeight: '100vh', px: 0 }}>
      <Typography variant="h4" gutterBottom>
        Админ-панель
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card
            sx={{
              cursor: 'pointer',
              border: activeTab === 2 ? '2px solid #1976d2' : '2px solid transparent',
              boxShadow: activeTab === 2 ? 6 : 1,
              transition: 'all 0.2s',
            }}
            onClick={() => setActiveTab(2)}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <People color={activeTab === 2 ? 'primary' : 'action'} sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.stats?.totalUsers || 0}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Пользователей
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card
            sx={{
              cursor: 'pointer',
              border: activeTab === 0 ? '2px solid #1976d2' : '2px solid transparent',
              boxShadow: activeTab === 0 ? 6 : 1,
              transition: 'all 0.2s',
            }}
            onClick={() => setActiveTab(0)}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Article color={activeTab === 0 ? 'primary' : 'action'} sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.stats?.totalPosts || 0}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Постов
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card
            sx={{
              cursor: 'pointer',
              border: activeTab === 1 ? '2px solid #1976d2' : '2px solid transparent',
              boxShadow: activeTab === 1 ? 6 : 1,
              transition: 'all 0.2s',
            }}
            onClick={() => setActiveTab(1)}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Flag color={activeTab === 1 ? 'warning' : 'action'} sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.stats?.pendingPosts || 0}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    На модерации
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card
            sx={{
              cursor: 'pointer',
              border: activeTab === 3 ? '2px solid #1976d2' : '2px solid transparent',
              boxShadow: activeTab === 3 ? 6 : 1,
              transition: 'all 0.2s',
            }}
            onClick={() => setActiveTab(3)}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Cancel color={activeTab === 3 ? 'error' : 'action'} sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.stats?.bannedUsers || 0}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Заблокированных
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="Все посты" />
          <Tab label="На модерации" />
          <Tab label="Пользователи" />
          <Tab label="Заблокированные" />
        </Tabs>
      </Box>

      {/* Tab: Все посты */}
      {activeTab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
            <Button variant="outlined" onClick={() => queryClient.invalidateQueries({ queryKey: ['allPosts'] })}>
              Обновить
            </Button>
          </Box>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Автор</TableCell>
                  <TableCell>Заголовок</TableCell>
                  <TableCell>Категория</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Дата</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingAllPosts ? (
                  <TableRow><TableCell colSpan={6}>Загрузка...</TableCell></TableRow>
                ) : !allPosts?.posts || allPosts.posts.length === 0 ? (
                  <TableRow><TableCell colSpan={6}>Посты не найдены</TableCell></TableRow>
                ) : (
                  allPosts.posts.map((post) => (
                    <TableRow key={post._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/post/${post._id}`)}>
                      <TableCell>{post.author?.username}</TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {post.title}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={post.category} size="small" />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={post.moderationStatus}
                          color={
                            post.moderationStatus === 'approved' ? 'success' :
                            post.moderationStatus === 'rejected' ? 'error' : 'warning'
                          }
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {new Date(post.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Tooltip title="Редактировать">
                            <IconButton size="small" color="primary" onClick={() => handleEditPost(post)}>
                              <Edit />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={post.isPublished ? 'Скрыть' : 'Показать'}>
                            <IconButton size="small" color={post.isPublished ? 'warning' : 'success'} onClick={() => handleTogglePublish(post)}>
                              {post.isPublished ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Удалить">
                            <IconButton size="small" color="error" onClick={() => handleDeletePost(post._id)}>
                              <Delete />
                            </IconButton>
                          </Tooltip>
                          {post.moderationStatus === 'approved' && (
                            <Tooltip title="Вернуть в модерацию (pending)">
                              <IconButton size="small" color="warning" onClick={e => { e.stopPropagation(); handleModeratePost(post, 'pending'); }}>
                                <Undo />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {/* Tab: На модерации */}
      {activeTab === 1 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Автор</TableCell>
                <TableCell>Заголовок</TableCell>
                <TableCell>Категория</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Дата</TableCell>
                <TableCell>Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {moderationPosts?.posts && moderationPosts.posts.length > 0 ? (
                moderationPosts.posts.map((post) => (
                  <TableRow key={post._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/post/${post._id}`)}>
                    <TableCell>{post.author?.username}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {post.title}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={post.category} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={post.moderationStatus}
                        color={
                          post.moderationStatus === 'approved' ? 'success' :
                          post.moderationStatus === 'rejected' ? 'error' : 'warning'
                        }
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(post.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Редактировать">
                          <IconButton size="small" color="primary" onClick={() => handleEditPost(post)}>
                            <Edit />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={post.isPublished ? 'Скрыть' : 'Показать'}>
                          <IconButton size="small" color={post.isPublished ? 'warning' : 'success'} onClick={() => handleTogglePublish(post)}>
                            {post.isPublished ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Удалить">
                          <IconButton size="small" color="error" onClick={() => handleDeletePost(post._id)}>
                            <Delete />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6}>Нет постов на модерации</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Tab: Пользователи */}
      {activeTab === 2 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Имя пользователя</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Роль</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Дата регистрации</TableCell>
                <TableCell>Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users?.users && users.users.length > 0 ? (
                users.users.map((user) => (
                  <TableRow key={user._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/user/${user.username}`)}>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip label={user.role} color={user.role === 'admin' ? 'error' : user.role === 'moderator' ? 'warning' : 'default'} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip label={user.isBanned ? 'Заблокирован' : 'Активен'} color={user.isBanned ? 'error' : 'success'} size="small" />
                    </TableCell>
                    <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Изменить роль">
                          <IconButton size="small" color="primary" onClick={() => setUserDialog({ open: true, user })}>
                            <Edit />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={user.isBanned ? 'Разблокировать' : 'Заблокировать'}>
                          <IconButton size="small" color={user.isBanned ? 'success' : 'error'} onClick={() => setBanDialog({ open: true, user, isBanned: !user.isBanned, reason: '' })}>
                            {user.isBanned ? <LockOpen /> : <Lock />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6}>Нет пользователей</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Tab: Заблокированные */}
      {activeTab === 3 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Имя пользователя</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Роль</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Дата регистрации</TableCell>
                <TableCell>Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users?.users && users.users.filter(u => u.isBanned).length > 0 ? (
                users.users.filter(u => u.isBanned).map((user) => (
                  <TableRow key={user._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/user/${user.username}`)}>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip label={user.role} color={user.role === 'admin' ? 'error' : user.role === 'moderator' ? 'warning' : 'default'} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip label={'Заблокирован'} color="error" size="small" />
                    </TableCell>
                    <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Разблокировать">
                          <IconButton size="small" color="success" onClick={() => setBanDialog({ open: true, user, isBanned: false, reason: '' })}>
                            <LockOpen />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6}>Нет заблокированных пользователей</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Moderation Dialog */}
      <Dialog open={moderationDialog.open} onClose={() => setModerationDialog({ open: false, post: null })}>
        <DialogTitle>Отклонить пост</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Причина отклонения"
            margin="normal"
            onChange={(e) => setModerationDialog(prev => ({ ...prev, note: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModerationDialog({ open: false, post: null })}>
            Отмена
          </Button>
          <Button
            color="error"
            onClick={() => handleModeratePost(moderationDialog.post, 'rejected', moderationDialog.note)}
          >
            Отклонить
          </Button>
        </DialogActions>
      </Dialog>

      {/* User Role Dialog */}
      <Dialog open={userDialog.open} onClose={() => setUserDialog({ open: false, user: null })}>
        <DialogTitle>Изменить роль пользователя</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Роль</InputLabel>
            <Select
              defaultValue={userDialog.user?.role || 'user'}
              onChange={(e) => setUserDialog(prev => ({ ...prev, role: e.target.value }))}
            >
              <MenuItem value="user">Пользователь</MenuItem>
              <MenuItem value="moderator">Модератор</MenuItem>
              <MenuItem value="admin">Администратор</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialog({ open: false, user: null })}>
            Отмена
          </Button>
          <Button
            onClick={() => handleUpdateUserRole(userDialog.user._id, userDialog.role)}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Post Dialog */}
      <Dialog open={editDialog.open} onClose={() => setEditDialog({ open: false, post: null })} maxWidth="sm" fullWidth>
        <DialogTitle>Редактировать пост</DialogTitle>
        <DialogContent>
          <Box component="form" id="edit-post-form" sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Заголовок"
              defaultValue={editDialog.post?.title || ''}
              fullWidth
              name="title"
              inputProps={{ maxLength: 300 }}
            />
            <TextField
              label="Текст"
              defaultValue={editDialog.post?.content || ''}
              fullWidth
              multiline
              minRows={4}
              name="content"
              inputProps={{ maxLength: 10000 }}
            />
            <TextField
              label="Категория"
              defaultValue={editDialog.post?.category || ''}
              fullWidth
              name="category"
            />
            <TextField
              label="Теги (через запятую)"
              defaultValue={editDialog.post?.tags?.join(', ') || ''}
              fullWidth
              name="tags"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog({ open: false, post: null })}>Отмена</Button>
          <Button
            type="submit"
            form="edit-post-form"
            onClick={() => {
              const form = document.getElementById('edit-post-form');
              const fields = {
                title: form.title.value,
                content: form.content.value,
                category: form.category.value,
                tags: form.tags.value.split(',').map(t => t.trim()).filter(Boolean),
              };
              handleSaveEdit(fields);
            }}
            disabled={editPostMutation.isLoading}
          >
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Модалка блокировки/разблокировки пользователя */}
      <Dialog open={banDialog.open} onClose={() => setBanDialog({ open: false, user: null, isBanned: false, reason: '' })}>
        <DialogTitle>{banDialog.isBanned ? 'Заблокировать пользователя' : 'Разблокировать пользователя'}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            {banDialog.isBanned
              ? `Вы уверены, что хотите заблокировать пользователя ${banDialog.user?.username}?`
              : `Вы уверены, что хотите разблокировать пользователя ${banDialog.user?.username}?`}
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
          <Button onClick={() => setBanDialog({ open: false, user: null, isBanned: false, reason: '' })}>
            Отмена
          </Button>
          <Button
            color={banDialog.isBanned ? 'error' : 'success'}
            onClick={() => {
              handleBanUser(banDialog.user._id, banDialog.isBanned, banDialog.reason);
              setBanDialog({ open: false, user: null, isBanned: false, reason: '' });
            }}
            variant="contained"
          >
            {banDialog.isBanned ? 'Заблокировать' : 'Разблокировать'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPanel; 