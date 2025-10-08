import React, { useState } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  Avatar,
  Chip,
  Divider,
  Alert,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm({
    defaultValues: {
      username: user?.username || '',
      bio: user?.bio || '',
      avatar: user?.avatar || '',
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const result = await updateProfile(data);
      if (!result.success) {
        setError('root', {
          type: 'manual',
          message: result.error,
        });
      }
    } catch (error) {
      setError('root', {
        type: 'manual',
        message: 'Произошла ошибка при обновлении профиля',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Необходимо войти в аккаунт для просмотра профиля
        </Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ width: '100vw', minHeight: '100vh', bgcolor: 'background.default', px: 0, py: 0 }}>
      <Typography variant="h4" gutterBottom>
        Профиль
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ maxWidth: '100vw', borderRadius: 0, boxShadow: 0 }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar
                src={user.avatar}
                alt={user.username}
                sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
              >
                {user.username?.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h5" gutterBottom>
                {user.username}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {user.email}
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Chip
                  label={`${user.karma} карма`}
                  color={user.karma > 0 ? 'success' : user.karma < 0 ? 'error' : 'default'}
                  variant="outlined"
                  sx={{ mr: 1 }}
                />
                <Chip
                  label={user.role}
                  color={
                    user.role === 'admin' ? 'error' :
                    user.role === 'moderator' ? 'warning' : 'default'
                  }
                  variant="outlined"
                />
              </Box>
              {user.bio && (
                <Typography variant="body2" sx={{ mt: 2 }}>
                  {user.bio}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
                На сайте с {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: ru })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={8}>
          <Card sx={{ maxWidth: '100vw', borderRadius: 0, boxShadow: 0 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройки профиля
              </Typography>
              {errors.root && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {errors.root.message}
                </Alert>
              )}
              <form onSubmit={handleSubmit(onSubmit)}>
                <TextField
                  fullWidth
                  label="Имя пользователя"
                  margin="normal"
                  {...register('username', {
                    required: 'Имя пользователя обязательно',
                    minLength: {
                      value: 3,
                      message: 'Имя пользователя должно содержать минимум 3 символа',
                    },
                    maxLength: {
                      value: 30,
                      message: 'Имя пользователя должно содержать максимум 30 символов',
                    },
                    pattern: {
                      value: /^[a-zA-Z0-9_]+$/,
                      message: 'Имя пользователя может содержать только буквы, цифры и знак подчеркивания',
                    },
                  })}
                  error={!!errors.username}
                  helperText={errors.username?.message}
                />
                <TextField
                  fullWidth
                  label="URL аватара"
                  margin="normal"
                  {...register('avatar')}
                  error={!!errors.avatar}
                  helperText={errors.avatar?.message || 'Оставьте пустым для использования стандартного аватара'}
                />
                <TextField
                  fullWidth
                  label="О себе"
                  multiline
                  rows={4}
                  margin="normal"
                  {...register('bio', {
                    maxLength: {
                      value: 500,
                      message: 'Биография должна содержать максимум 500 символов',
                    },
                  })}
                  error={!!errors.bio}
                  helperText={`${errors.bio?.message || ''} ${(user.bio || '').length}/500 символов`}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading}
                  sx={{ mt: 3 }}
                >
                  {loading ? 'Сохранение...' : 'Сохранить изменения'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Profile; 