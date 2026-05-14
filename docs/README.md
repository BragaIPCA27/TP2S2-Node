# IPCA Cursos - Node.js Version

A modern **Express.js + MongoDB** application for managing courses and student enrollments at IPCA.

> This is a complete migration from PHP to Node.js with an MVC architecture.

---

## Features

✅ User authentication & registration  
✅ Course management  
✅ Student enrollments & approvals  
✅ Admin dashboard  
✅ User profile management  
✅ Session management with MongoDB store  
✅ RESTful API  
✅ MVC architecture  

---

## Tech Stack

- **Runtime:** Node.js v16+
- **Framework:** Express.js 4.x
- **Database:** MongoDB
- **Template Engine:** EJS
- **Session Store:** MongoDB (connect-mongo)
- **Process Manager:** Nodemon (dev), PM2 (production)

---

## Quick Start

### Prerequisites

- Node.js v16 or higher
- MongoDB running locally or Atlas connection
- npm or yarn

### Installation

1. **Clone and navigate to project:**
```bash
cd nodejs
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your MongoDB credentials
```

4. **Start MongoDB:**
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongo mongo:latest

# Or locally if installed
mongod
```

5. **Start development server:**
```bash
npm run dev
```

6. **Open browser:**
```
http://localhost:3000
```

---

## Project Structure

```
nodejs/
├── config/               # Configuration files
│   ├── database.js      # MongoDB connection
│   └── constants.js     # App constants
├── controllers/          # Business logic
├── middleware/           # Express middleware
├── models/               # MongoDB schemas/models
├── routes/               # API routes
├── utils/                # Helper functions
├── views/                # EJS templates
├── public/               # Static files (CSS, JS, images)
├── server.js            # App entry point
├── package.json
└── .env                 # Environment variables
```

---

## Available Scripts

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start

# Install dependencies
npm install

# Add a package
npm install package-name
```

---

## Environment Variables

Create `.env` file:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017
MONGO_DB=ipca

# Session
SESSION_SECRET=dev-secret-key-change-in-production
```

---

## Documentation

- **[Quick Start Guide](./QUICKSTART.md)** - Get running in 5 minutes
- **[API Documentation](./API.md)** - Complete endpoint reference

---

## API Endpoints

### Public Routes
- `GET /auth/login` - Login page
- `POST /auth/login` - Submit login
- `GET /auth/register` - Registration page
- `POST /auth/register` - Submit registration

### Protected Routes (require login)
- `GET /` - Dashboard
- `GET /api/cursos` - List courses
- `GET /api/matriculas` - List enrollments
- `GET /api/users/:login` - User profile

### Admin Routes (require admin role)
- `POST /api/cursos` - Create course
- `PUT /api/cursos/:id` - Update course
- `DELETE /api/cursos/:id` - Delete course
- `POST /api/matriculas/:id/approve` - Approve enrollment
- `POST /api/users/:login/approve` - Approve user

---

## Database Schema

### Collections

**users**
```javascript
{
  _id: ObjectId,
  login: String (unique),
  pwd: String (MD5),
  grupo: String (ALUNO|FUNCIONARIO|ADMIN),
  approval_status: String (PENDING|APPROVED|REJECTED),
  perfil: {
    nome: String,
    email: String,
    telefone: String,
    morada: String
  },
  created_at: Date,
  updated_at: Date
}
```

**cursos**
```javascript
{
  _id: ObjectId,
  nome: String,
  descricao: String,
  duracao: Number,
  created_at: Date,
  updated_at: Date
}
```

**matriculas**
```javascript
{
  _id: ObjectId,
  aluno_login: String,
  curso_id: ObjectId,
  status: String (PENDING|APPROVED|REJECTED),
  approved_by: String,
  approved_at: Date,
  rejection_reason: String,
  created_at: Date,
  updated_at: Date
}
```

---

## Authentication

Sessions are stored in MongoDB using `connect-mongo` middleware.

**Login Flow:**
1. User submits credentials
2. Password validated (MD5 hash)
3. User approval status checked
4. Session created on server
5. Session ID sent via secure HTTP-only cookie

**Logout:**
```javascript
GET /auth/logout
```

---

## Development

### Adding a New Route

1. **Create controller:**
```javascript
// controllers/MyController.js
export class MyController {
  static async list(req, res) { ... }
}
```

2. **Create route:**
```javascript
// routes/my.js
import { MyController } from '../controllers/MyController.js';
const router = express.Router();
router.get('/', MyController.list);
export default router;
```

3. **Register in server:**
```javascript
// server.js
import myRoutes from './routes/my.js';
app.use('/api/my', myRoutes);
```

---

### Adding a New Model

```javascript
// models/MyModel.js
import { getCollection } from '../config/database.js';

export class MyModel {
  static async findAll() {
    const collection = getCollection('my_collection');
    return await collection.find({}).toArray();
  }
}
```

---

## Testing

### Manual Testing with cURL

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -d "login=test&pwd=123&pwd_confirm=123&nome=Test&email=test@test.com"

# List courses
curl http://localhost:3000/api/cursos
```

### Testing with Postman

Import the provided Postman collection for easier API testing.

---

## Performance

### Database Indexing

Create indexes for faster queries:

```javascript
// In MongoDB shell
db.users.createIndex({ login: 1 }, { unique: true })
db.matriculas.createIndex({ aluno_login: 1 })
```

### Connection Pooling

MongoDB client automatically manages connection pooling. Adjust in `.env`:

```env
MONGO_URI=mongodb://localhost:27017/?maxPoolSize=10&minPoolSize=5
```

---

## Deployment

### Using PM2

```bash
npm install -g pm2

pm2 start server.js --name "ipca-cursos"
pm2 save
pm2 startup
```

### Using Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

EXPOSE 3000
CMD ["npm", "start"]
```

### Production Environment

1. Set `NODE_ENV=production`
2. Update `SESSION_SECRET` to a secure value
3. Use managed MongoDB (Atlas) instead of local
4. Enable SSL/TLS
5. Set up proper logging

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED 27017` | MongoDB not running. Start with `mongod` or Docker |
| `Module not found` | Run `npm install` |
| `Port 3000 in use` | Change `PORT` in `.env` or kill process: `lsof -ti :3000 \| xargs kill -9` |
| `Session not persisting` | Check MongoDB connection, verify sessions collection exists |

---

## Security Considerations

⚠️ **Current implementation uses MD5 for passwords** - NOT recommended for production!

For production, use bcrypt:
```bash
npm install bcrypt
```

Replace MD5 hashing with bcrypt in auth flow.

---

## Future Improvements

- [ ] Replace MD5 with bcrypt for password hashing
- [ ] Add rate limiting for login attempts
- [ ] Implement JWT tokens for API auth
- [ ] Add email verification for registration
- [ ] Add two-factor authentication
- [ ] Create React/Vue frontend SPA
- [ ] Add comprehensive test suite
- [ ] Implement GraphQL API option
- [ ] Add WebSocket support for real-time updates
- [ ] Create mobile app API

---

## Contributing

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Commit changes: `git commit -am 'Add my feature'`
3. Push to branch: `git push origin feature/my-feature`
4. Submit pull request

---

## License

[Your License Here]

---

## Support

For questions or issues:
- Review [API Documentation](./API.md)
- Check server logs: `npm run dev`

---

**Migration Status:** ✅ Complete (PHP → Node.js + Express + MongoDB)

Last Updated: 2024-01-15
