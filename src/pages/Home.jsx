import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Avatar,
  Box,
  IconButton,
  Tabs,
  Tab,
  Pagination,
  Skeleton,
  Alert,
} from '@mui/material';
import {
  ThumbUp,
  ThumbDown,
  Comment,
  Visibility,
  TrendingUp,
  Whatshot,
  NewReleases,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const PostCard = ({ post, onVote }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleVote = async (voteType) => {
    if (!user) {
      navigate('/login');
      return;
    }
    await onVote(post._id, voteType);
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

const Home = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [sortBy, setSortBy] = useState('newest');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  const search = searchParams.get('search') || '';
  const tag = searchParams.get('tag') || '';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['posts', page, sortBy, category, search, tag],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        sort: sortBy,
      });

      if (category !== 'all') params.append('category', category);
      if (search) params.append('search', search);
      if (tag) params.append('tag', tag);

      const response = await axios.get(`http://localhost:5050/api/posts?${params}`);
      return response.data;
    },
    keepPreviousData: true,
  });

  const handleVote = async (postId, voteType) => {
    try {
      await axios.post(`http://localhost:5050/api/posts/${postId}/vote`, {
        voteType,
      });
      refetch();
    } catch (error) {
      console.error('Vote error:', error);
    }
  };

  const handleSortChange = (event, newValue) => {
    setSortBy(newValue);
    setPage(1);
  };

  const handleCategoryChange = (event, newValue) => {
    setCategory(newValue);
    setPage(1);
  };

  const handlePageChange = (event, value) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categories = [
    { value: 'all', label: 'Все', icon: <Whatshot /> },
    { value: 'technology', label: 'Технологии', icon: <TrendingUp /> },
    { value: 'science', label: 'Наука', icon: <NewReleases /> },
    { value: 'entertainment', label: 'Развлечения', icon: <Whatshot /> },
    { value: 'news', label: 'Новости', icon: <NewReleases /> },
    { value: 'lifestyle', label: 'Образ жизни', icon: <TrendingUp /> },
    { value: 'other', label: 'Другое', icon: <Whatshot /> },
  ];

  const sortOptions = [
    { value: 'newest', label: 'Новые', icon: <NewReleases /> },
    { value: 'popular', label: 'Популярные', icon: <TrendingUp /> },
    { value: 'trending', label: 'В тренде', icon: <Whatshot /> },
  ];

  if (error) {
    return (
      <Box sx={{ width: '100vw', minHeight: '100vh', bgcolor: 'background.default', p: 2 }}>
        <Alert severity="error">
          Ошибка загрузки постов: {error.message}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100vw', minHeight: '100vh', bgcolor: 'background.default', px: 0, py: 0 }}>
      <Grid container spacing={{ xs: 1, sm: 3 }}>
        <Grid item xs={12} md={8}>
          <Box sx={{ mb: { xs: 1, sm: 3 } }}>
            <Tabs
              value={sortBy}
              onChange={handleSortChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ mb: { xs: 1, sm: 2 } }}
            >
              {sortOptions.map((option) => (
                <Tab
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  icon={option.icon}
                  iconPosition="start"
                  sx={{ minWidth: 80 }}
                />
              ))}
            </Tabs>
            <Tabs
              value={category}
              onChange={handleCategoryChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ mb: { xs: 1, sm: 2 } }}
            >
              {categories.map((cat) => (
                <Tab
                  key={cat.value}
                  value={cat.value}
                  label={cat.label}
                  icon={cat.icon}
                  iconPosition="start"
                  sx={{ minWidth: 80 }}
                />
              ))}
            </Tabs>
          </Box>

          {isLoading ? (
            Array.from(new Array(5)).map((_, index) => (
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
          ) : (
            <>
              {data?.posts?.map((post) => (
                <PostCard key={post._id} post={post} onVote={handleVote} />
              ))}

              {data?.posts?.length === 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Посты не найдены. Попробуйте изменить фильтры или создать новый пост!
                </Alert>
              )}

              {data?.pagination && data.pagination.total > 1 && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                  <Pagination
                    count={data.pagination.total}
                    page={page}
                    onChange={handlePageChange}
                    color="primary"
                  />
                </Box>
              )}
            </>
          )}
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ position: { md: 'sticky', xs: 'static' }, top: { md: 100, xs: 'auto' }, mb: { xs: 2, md: 0 }, boxShadow: { xs: 0, md: 3 }, maxWidth: '100vw', borderRadius: 0 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                Создать пост
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Поделитесь своими мыслями с сообществом
              </Typography>
              <Button
                variant="contained"
                fullWidth
                onClick={() => navigate('/create')}
                disabled={!user}
                sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
              >
                {user ? 'Создать пост' : 'Войдите для создания поста'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Home; 