# API Documentation - IPCA Cursos

## Base URL

```
http://localhost:3000/api
```

## Authentication

Sessions are managed via cookies. After login, include cookies in subsequent requests.

---

## Endpoints

### Authentication

#### Login
```
POST /auth/login
Content-Type: application/x-www-form-urlencoded

login=user@example.com&pwd=password123
```

**Response:**
```json
{ "message": "Login successful", "redirectTo": "/" }
```

---

#### Register
```
POST /auth/register
Content-Type: application/x-www-form-urlencoded

login=newuser&pwd=password123&pwd_confirm=password123&nome=Full Name&email=email@example.com
```

**Response:**
```json
{ "message": "Account created successfully" }
```

---

#### Logout
```
GET /auth/logout
```

---

### Courses (Cursos)

#### List All Courses
```
GET /cursos
```

**Response:**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "nome": "Web Development",
    "descricao": "Learn web development",
    "duracao": 60,
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

---

#### Get Course Detail
```
GET /cursos/:id
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "nome": "Web Development",
  "descricao": "Learn web development",
  "duracao": 60,
  "created_at": "2024-01-15T10:30:00Z"
}
```

---

#### Create Course (Admin only)
```
POST /cursos
Content-Type: application/json
Authorization: Required (Admin)

{
  "nome": "New Course",
  "descricao": "Course description",
  "duracao": 120
}
```

**Response:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "message": "Curso created successfully"
}
```

---

#### Update Course (Admin only)
```
PUT /cursos/:id
Content-Type: application/json
Authorization: Required (Admin)

{
  "nome": "Updated Course Name",
  "descricao": "Updated description",
  "duracao": 100
}
```

---

#### Delete Course (Admin only)
```
DELETE /cursos/:id
Authorization: Required (Admin)
```

---

### Enrollments (Matriculas)

#### List All Enrollments
```
GET /matriculas
Authorization: Required (Login)
```

**Response:**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "aluno_login": "student1",
    "curso_id": "507f1f77bcf86cd799439012",
    "status": "APPROVED",
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

---

#### Get Enrollments by Student
```
GET /matriculas/aluno/:alunoLogin
Authorization: Required (Login)
```

---

#### Get Enrollment Detail
```
GET /matriculas/:id
Authorization: Required (Login)
```

---

#### Create Enrollment
```
POST /matriculas
Content-Type: application/json
Authorization: Required (Login)

{
  "aluno_login": "student1",
  "curso_id": "507f1f77bcf86cd799439012"
}
```

**Possible Responses:**
- `201 Created` - Enrollment created successfully
- `409 Conflict` - Student already enrolled in this course
- `404 Not Found` - Course not found

---

#### Approve Enrollment (Admin only)
```
POST /matriculas/:id/approve
Content-Type: application/json
Authorization: Required (Admin)

{
  "approvedBy": "admin1"
}
```

---

#### Reject Enrollment (Admin only)
```
POST /matriculas/:id/reject
Content-Type: application/json
Authorization: Required (Admin)

{
  "reason": "Did not meet prerequisites"
}
```

---

### Users

#### Get User Profile
```
GET /users/:login
Authorization: Required (Login)
```

**Response:**
```json
{
  "login": "user1",
  "nome": "Full Name",
  "email": "user@example.com",
  "telefone": "123456789",
  "morada": "Address",
  "grupo": "ALUNO"
}
```

---

#### Update User Profile
```
PUT /users/:login
Content-Type: application/json
Authorization: Required (Login)

{
  "nome": "New Full Name",
  "email": "newemail@example.com",
  "telefone": "987654321",
  "morada": "New Address"
}
```

---

#### List All Users (Admin only)
```
GET /users
Authorization: Required (Admin)
```

---

#### Approve User (Admin only)
```
POST /users/:login/approve
Authorization: Required (Admin)
```

---

#### Reject User (Admin only)
```
POST /users/:login/reject
Authorization: Required (Admin)
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Login required |
| 403 | Forbidden - Admin access required |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 500 | Server Error - Internal error |

---

## Error Responses

All errors follow this format:

```json
{
  "error": "Error description"
}
```

Example:
```json
{
  "error": "Failed to create matricula"
}
```

---

## Testing with Postman

1. Import the following collection URL:
   - Create a new collection called "IPCA Cursos"
   - Add requests for each endpoint
   - Use `{{baseUrl}}` variable set to `http://localhost:3000/api`

---

## Rate Limiting

Currently no rate limiting. Consider adding rate-limiter for production:

```bash
npm install express-rate-limit
```

---

## Webhooks

Not currently implemented. Consider adding webhooks for:
- Enrollment approvals
- User registrations
- Account status changes
