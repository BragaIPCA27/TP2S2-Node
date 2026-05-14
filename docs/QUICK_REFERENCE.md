# Quick Reference: Account Creation Fixes

## Files Modified (2 files)

### 1. `Cursos/nodejs/routes/auth.js`

**What changed:** Added multer file upload middleware

```javascript
// NEW: Add imports and storage config at top of file
import multer from 'multer';
import fs from 'fs';
import path from 'path';

// NEW: Setup destination and filename strategy
const perfisDir = path.join(process.cwd(), 'public', 'img', 'perfis');
if (!fs.existsSync(perfisDir)) {
  fs.mkdirSync(perfisDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) { cb(null, perfisDir); },
  filename(req, file, cb) {
    const ext = (file.mimetype || '').split('/').pop() || 'jpg';
    const name = 'perfil_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    cb(null, name);
  }
});

const upload = multer({ storage });

// CHANGED: Add middleware to register POST route
router.post('/register', upload.single('foto_aluno'), AuthController.register);
```

---

### 2. `Cursos/nodejs/controllers/AuthController.js`

**What changed:** Two sections in `register()` method

#### Section A: Photo Handling (lines ~174-207)

**Added:** File validation for uploaded photos (type + size)

```javascript
} else if (tipoConta === 'ALUNO' && req.file) {
  // NEW: Validate file type and size to match PHP rules
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  const file = req.file;
  if (!file || !file.mimetype || !allowed.includes(file.mimetype)) {
    return renderError('Seleciona uma imagem valida em JPG, PNG ou WebP.', req.body);
  }
  if (file.size && file.size > 2 * 1024 * 1024) {
    return renderError('A fotografia nao pode ultrapassar 2MB.', req.body);
  }
  // NEW: Set public path from multer filename
  try {
    fotoPath = '/img/perfis/' + req.file.filename;
  } catch (e) {
    console.error('Error handling uploaded file:', e);
    return renderError('Erro ao guardar a fotografia de perfil.', req.body);
  }
```

#### Section B: Matricula with Rollback (lines ~220-250)

**Added:** Error handling for matricula insert; cleanup if failure

```javascript
// NEW: Wrap in try-catch and rollback on error
try {
  await db.collection('matriculas').insertOne({
    login: login.trim(),
    curso_id: cursoAlunoId,
    status: 'PENDING',
    created_at: new Date(),
  });
} catch (matErr) {
  // NEW: Rollback created user and photo
  try { 
    await db.collection('users').deleteOne({ login: login.trim() }); 
  } catch (e) { 
    console.error('Rollback: failed to remove user after matricula error', e); 
  }
  if (fotoPath && fotoPath.startsWith('/img/perfis/')) {
    try {
      const { default: fs } = await import('fs');
      const { default: path } = await import('path');
      const filename = fotoPath.replace(/^\/+/, '').replace(/^img\/perfis\//, '');
      const full = path.join(process.cwd(), 'public', 'img', 'perfis', filename);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } catch (e) {
      console.error('Rollback: failed to remove uploaded photo', e);
    }
  }
  throw matErr;
}
```

---

## Issues Fixed

| Issue | Root Cause | Fix |
|-------|-----------|-----|
| **Uploaded photos not saved** | No multer middleware | Added multer diskStorage to route |
| **req.file always undefined** | No upload.single() on POST | Applied middleware to register route |
| **Photo path not persisted** | No logic to map req.file → DB | Set fotoPath from req.file.filename |
| **Invalid file types accepted** | No type validation | Added MIME type check (JPG/PNG/WebP) |
| **Oversized photos accepted** | No size validation | Added ≤2MB check |
| **Orphaned files on error** | No cleanup on matricula fail | Added rollback deletion logic |

---

## Account Types

### ALUNO (Student)
- **Required:** name, email, phone, address, course, photo
- **Creates:** users + alunos + matriculas records
- **Status:** PENDING (needs admin approval)

### FUNCIONARIO (Staff)
- **Required:** login, password only
- **Creates:** users record only
- **Status:** PENDING (needs admin approval)

---

## Quick Test Commands

```bash
# Start server
npm start

# Seed database (optional)
node scripts/seed.js

# Test ALUNO registration with photo
# 1. Open http://localhost:3000/auth/register
# 2. Select "Aluno"
# 3. Fill all fields and select photo
# 4. Submit and verify success message

# Test FUNCIONARIO registration
# 1. Open http://localhost:3000/auth/register
# 2. Select "Funcionário"
# 3. Fill only login + password
# 4. Submit and verify success message

# Check MongoDB
# db.users.findOne({ login: '<login>' })
# db.matriculas.findOne({ login: '<login>' })
# db.alunos.findOne({ login: '<login>' })

# Check photo stored
# ls Cursos/nodejs/public/img/perfis/
```

---

## Behavior Parity: PHP ↔ Node.js

| Behavior | PHP | Node.js |
|----------|-----|---------|
| **ALUNO photo required** | ✅ Yes | ✅ Yes |
| **Photo stored to disk** | ✅ assets/img/perfis/ | ✅ public/img/perfis/ |
| **Photo path in DB** | ✅ alunos.foto_path | ✅ users.perfil.foto_path |
| **Type validation** | ✅ JPG/PNG/WebP | ✅ JPG/PNG/WebP |
| **Size validation** | ✅ ≤2MB | ✅ ≤2MB |
| **Rollback on error** | ✅ Transaction commit fail | ✅ Catch block delete |
| **FUNCIONARIO minimal** | ✅ login+pwd only | ✅ login+pwd only |
| **Approval status** | ✅ PENDING | ✅ PENDING |
| **Login blocked until approval** | ✅ Yes | ✅ Yes |

---

## Environment & Dependencies

**Required Node.js packages:**
- `multer` — file upload handling
- `express` — web framework
- `mongodb` — database driver
- All others from package.json

**Required directories:**
- `Cursos/nodejs/public/img/perfis/` — will be created automatically by code

**Required permissions:**
- Node.js process must have write access to `public/img/perfis/`

---

**Document:** Account Creation Migration Fix  
**Last Updated:** May 13, 2026  
**Status:** Complete and Ready for Testing
