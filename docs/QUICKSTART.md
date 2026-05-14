# Quick Start Guide - Node.js Version

## 5-Minute Setup

### 1. Navigate to Node.js directory

```bash
cd nodejs
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start MongoDB (if not running)

```bash
# Using Docker (easiest):
docker run -d -p 27017:27017 --name mongo mongo:latest

# Or if installed locally:
mongod
```

### 4. Start the app

```bash
npm run dev
```

### 5. Open browser

Visit: `http://localhost:3000`

---

## Test the Application

### Create a test account

1. Click "Criar conta" on login page
2. Fill in: login, name, email, password
3. Submit
4. Login with credentials
5. You'll see the dashboard (account pending admin approval)

### Admin Access

To test admin features, manually update a user in MongoDB:

```bash
# Using MongoDB shell:
mongosh
use ipca
db.users.updateOne({ login: "your_login" }, { $set: { grupo: "ADMIN", approval_status: "APPROVED" } })
```

---

## Common Commands

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Install new package
npm install package-name

# Update environment variables
nano .env  # or use your preferred editor
```

---

## API Quick Test (using curl)

```bash
# Register user
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "login": "testuser",
    "pwd": "password123",
    "pwd_confirm": "password123",
    "nome": "Test User",
    "email": "test@example.com"
  }'

# List courses
curl http://localhost:3000/api/cursos

# Create course (admin only)
curl -X POST http://localhost:3000/api/cursos \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Course Name",
    "descricao": "Course Description",
    "duracao": 60
  }'
```

---

## Next: Migrating Your Data

If you have existing data in the old system, you'll need to:

1. Export data from old system
2. Import into MongoDB collections
3. Run any necessary schema conversions

---

## Need Help?

- Check the console output for error messages
- Verify MongoDB is running and accessible
- Ensure `.env` file has correct settings
