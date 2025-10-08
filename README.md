# BlogApp - Современное блог-приложение

Современное блог-приложение в стиле Pikabu.ru, построенное на стеке MERN (MongoDB, Express.js, React, Node.js) с использованием Material-UI для дизайна.

## 🚀 Возможности

### Для пользователей:
- 📝 Создание и публикация постов
- 🏷️ Категории и теги для постов
- 👍👎 Система голосования (лайки/дизлайки)
- 💬 Комментарии к постам
- 👤 Профили пользователей с кармой
- 🔍 Поиск и фильтрация постов
- 📱 Адаптивный дизайн

### Для модераторов и администраторов:
- 🛡️ Админ-панель с функциями модерации
- ✅ Одобрение/отклонение постов
- 🔒 Блокировка комментариев
- 📌 Закрепление постов
- 👥 Управление пользователями
- 🚫 Блокировка пользователей
- 📊 Статистика и аналитика

## 🛠️ Технологии

### Backend:
- **Node.js** - серверная среда выполнения
- **Express.js** - веб-фреймворк
- **MongoDB** - база данных
- **Mongoose** - ODM для MongoDB
- **JWT** - аутентификация
- **bcryptjs** - хеширование паролей
- **express-validator** - валидация данных

### Frontend:
- **React 19** - UI библиотека
- **Material-UI (MUI)** - компоненты и дизайн
- **React Router** - маршрутизация
- **React Query** - управление состоянием
- **React Hook Form** - формы
- **Axios** - HTTP клиент
- **date-fns** - работа с датами

## 📦 Установка и запуск

### Предварительные требования:
- Node.js (версия 18 или выше)
- MongoDB (локально или MongoDB Atlas)
- npm или yarn

### 1. Клонирование репозитория
```bash
git clone <repository-url>
cd my-blog-app
```

### 2. Установка зависимостей

#### Frontend зависимости:
```bash
npm install
```

#### Backend зависимости:
```bash
cd server
npm install
cd ..
```

### 3. Настройка базы данных

Убедитесь, что MongoDB запущена локально или используйте MongoDB Atlas.

### 4. Настройка переменных окружения

Создайте файл `.env` в папке `server`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/blog-app
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 5. Запуск приложения

#### Вариант 1: Запуск через npm script (рекомендуется)
```bash
npm run dev:full
```

#### Вариант 2: Запуск серверов отдельно

В первом терминале (backend):
```bash
cd server
npm run dev
```

Во втором терминале (frontend):
```bash
npm run dev
```

### 6. Открытие приложения

Откройте браузер и перейдите по адресу: `http://localhost:5173`

## 🗂️ Структура проекта

```
my-blog-app/
├── src/                    # Frontend код
│   ├── components/         # React компоненты
│   ├── contexts/          # React контексты
│   ├── pages/             # Страницы приложения
│   └── App.jsx            # Главный компонент
├── server/                # Backend код
│   ├── models/            # Mongoose модели
│   ├── routes/            # API маршруты
│   ├── middleware/        # Express middleware
│   └── index.js           # Сервер
├── package.json           # Frontend зависимости
└── server/package.json    # Backend зависимости
```

## 🔧 API Endpoints

### Аутентификация:
- `POST /api/auth/register` - регистрация
- `POST /api/auth/login` - вход
- `GET /api/auth/me` - получение текущего пользователя
- `PUT /api/auth/profile` - обновление профиля

### Посты:
- `GET /api/posts` - получение списка постов
- `GET /api/posts/:id` - получение поста
- `POST /api/posts` - создание поста
- `PUT /api/posts/:id` - обновление поста
- `DELETE /api/posts/:id` - удаление поста
- `POST /api/posts/:id/vote` - голосование
- `POST /api/posts/:id/comments` - добавление комментария

### Пользователи:
- `GET /api/users/:username` - профиль пользователя
- `GET /api/users/:username/posts` - посты пользователя

### Админ-панель:
- `GET /api/admin/stats` - статистика
- `GET /api/admin/posts/moderation` - посты для модерации
- `PUT /api/admin/posts/:id/moderate` - модерация поста
- `GET /api/admin/users` - список пользователей
- `PUT /api/admin/users/:id/role` - изменение роли
- `PUT /api/admin/users/:id/ban` - блокировка пользователя

## 👥 Роли пользователей

- **user** - обычный пользователь
- **moderator** - модератор (может модерировать посты)
- **admin** - администратор (полные права)

## 🎨 Особенности дизайна

- Современный Material Design
- Адаптивная верстка
- Темная/светлая тема
- Анимации и переходы
- Интуитивный интерфейс

## 🔒 Безопасность

- JWT аутентификация
- Хеширование паролей
- Валидация данных
- Защита от CSRF
- Rate limiting
- Helmet.js для безопасности

## 🚀 Развертывание

### Frontend (Vercel/Netlify):
```bash
npm run build
```

### Backend (Heroku/Railway):
```bash
cd server
npm start
```

## 🤝 Вклад в проект

1. Форкните репозиторий
2. Создайте ветку для новой функции
3. Внесите изменения
4. Создайте Pull Request

## 📄 Лицензия

MIT License

## 👨‍💻 Автор

Создано с ❤️ для демонстрации возможностей современной веб-разработки.

---

**Примечание:** Это демонстрационный проект. Для продакшена обязательно измените JWT_SECRET и настройте дополнительные меры безопасности.
