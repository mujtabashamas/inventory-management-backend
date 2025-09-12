# Express.js PostgreSQL Backend

A complete Express.js backend application with PostgreSQL database integration using TypeORM.

## Features

- **Express.js** - Fast, unopinionated web framework
- **PostgreSQL** - Robust relational database
- **TypeORM** - Object-relational mapping with Entity Schema pattern
- **JWT Authentication** - Secure user authentication
- **Input Validation** - Request validation using express-validator
- **Error Handling** - Centralized error handling middleware
- **Security** - Helmet, CORS, Rate limiting
- **Logging** - Morgan HTTP request logger

## Project Structure

```
├── src/
│   ├── constants/          # Application constants
│   ├── controllers/        # Route controllers
│   ├── entities/          # Database entities (TypeORM)
│   ├── middleware/        # Custom middleware
│   ├── routes/           # API routes
│   └── services/         # Business logic services
├── server.js             # Application entry point
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd express-postgres-backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
NODE_ENV=development
PORT=3000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=express_app

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

4. Create PostgreSQL database:
```sql
CREATE DATABASE express_app;
```

5. Start the application:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/logout` - User logout (protected)

### Users
- `GET /api/users` - Get all users (protected)
- `GET /api/users/:id` - Get user by ID (protected)
- `GET /api/users/profile` - Get current user profile (protected)
- `PUT /api/users/profile` - Update user profile (protected)
- `PUT /api/users/avatar` - Upload user avatar (protected)

## Database Schema

### Users Table
- `id` (UUID, Primary Key)
- `email` (VARCHAR, Unique)
- `password` (VARCHAR)
- `firstName` (VARCHAR)
- `lastName` (VARCHAR)
- `username` (VARCHAR, Unique)
- `bio` (TEXT)
- `avatar` (VARCHAR)
- `dateOfBirth` (DATE)
- `phone` (VARCHAR)
- `address` (JSONB)
- `preferences` (JSONB)
- `isPublic` (BOOLEAN)
- `isActive` (BOOLEAN)
- `isVerified` (BOOLEAN)
- `lastLogin` (TIMESTAMP)
- `createdAt` (TIMESTAMP)
- `updatedAt` (TIMESTAMP)

## Usage Examples

### Register a new user
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "REDACTED",
    "firstName": "John",
    "lastName": "Doe",
    "username": "johndoe"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "REDACTED"
  }'
```

### Get current user (with token)
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Security Features

- **Helmet** - Sets various HTTP headers
- **CORS** - Cross-Origin Resource Sharing
- **Rate Limiting** - Prevents abuse
- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - bcrypt for password security
- **Input Validation** - Validates and sanitizes input

## Error Handling

The application includes comprehensive error handling:
- Validation errors
- Database errors
- JWT errors
- Custom application errors
- 404 Not Found handler

## Development

### Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

### Adding New Features

1. Create entity in `src/entities/`
2. Add controller in `src/controllers/`
3. Create service in `src/services/`
4. Define routes in `src/routes/`
5. Add validation middleware if needed

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the ISC License.