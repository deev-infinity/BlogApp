import React, { useState } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const CreatePost = () => {
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const navigate = useNavigate();

  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm({
    defaultValues: {
      title: '',
      content: '',
      category: 'other',
    },
  });

  const categories = [
    { value: 'technology', label: 'Технологии' },
    { value: 'science', label: 'Наука' },
    { value: 'entertainment', label: 'Развлечения' },
    { value: 'news', label: 'Новости' },
    { value: 'lifestyle', label: 'Образ жизни' },
    { value: 'other', label: 'Другое' },
  ];

  const handleAddTag = (event) => {
    event.preventDefault();
    if (tagInput.trim() && tags.length < 10) {
      const newTag = tagInput.trim().toLowerCase();
      if (!tags.includes(newTag)) {
        setTags([...tags, newTag]);
        setTagInput('');
      }
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const postData = {
        ...data,
        tags,
      };

      const response = await axios.post('http://localhost:5050/api/posts', postData);
      
      toast.success('Пост создан успешно!');
      navigate(`/post/${response.data.post._id}`);
    } catch (error) {
      const message = error.response?.data?.message || 'Ошибка создания поста';
      toast.error(message);
      
      if (error.response?.data?.errors) {
        error.response.data.errors.forEach(err => {
          setError(err.path, {
            type: 'manual',
            message: err.msg,
          });
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100vw', minHeight: '100vh', bgcolor: 'background.default', px: 0, py: 0 }}>
      <Card elevation={3} sx={{ maxWidth: '100vw', borderRadius: 0, boxShadow: 0 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              Создать новый пост
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Поделитесь своими мыслями с сообществом
            </Typography>
          </Box>

          <form onSubmit={handleSubmit(onSubmit)}>
            <Controller
              name="title"
              control={control}
              rules={{
                required: 'Заголовок обязателен',
                minLength: {
                  value: 1,
                  message: 'Заголовок должен содержать минимум 1 символ',
                },
                maxLength: {
                  value: 300,
                  message: 'Заголовок должен содержать максимум 300 символов',
                },
              }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Заголовок"
                  margin="normal"
                  error={!!errors.title}
                  helperText={errors.title?.message}
                />
              )}
            />

            <Controller
              name="category"
              control={control}
              rules={{ required: 'Категория обязательна' }}
              render={({ field }) => (
                <FormControl fullWidth margin="normal" error={!!errors.category}>
                  <InputLabel>Категория</InputLabel>
                  <Select {...field} label="Категория">
                    {categories.map((category) => (
                      <MenuItem key={category.value} value={category.value}>
                        {category.label}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.category && (
                    <Typography variant="caption" color="error">
                      {errors.category.message}
                    </Typography>
                  )}
                </FormControl>
              )}
            />

            <Box sx={{ mt: 2, mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Теги (максимум 10)
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <TextField
                  size="small"
                  placeholder="Добавить тег"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag(e)}
                  disabled={tags.length >= 10}
                />
                <Button
                  variant="outlined"
                  onClick={handleAddTag}
                  disabled={!tagInput.trim() || tags.length >= 10}
                >
                  Добавить
                </Button>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {tags.map((tag, index) => (
                  <Chip
                    key={index}
                    label={tag}
                    onDelete={() => handleRemoveTag(tag)}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>

            <Controller
              name="content"
              control={control}
              rules={{
                required: 'Содержание обязательно',
                minLength: {
                  value: 1,
                  message: 'Содержание должно содержать минимум 1 символ',
                },
                maxLength: {
                  value: 10000,
                  message: 'Содержание должно содержать максимум 10000 символов',
                },
              }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Содержание"
                  multiline
                  rows={12}
                  margin="normal"
                  error={!!errors.content}
                  helperText={`${field.value.length}/10000 символов`}
                />
              )}
            />

            <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Создание...' : 'Опубликовать'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/')}
              >
                Отмена
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};

export default CreatePost; 