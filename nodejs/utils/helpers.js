import crypto from 'crypto';
import { ObjectId } from 'mongodb';

export const md5 = (str) => {
  return crypto.createHash('md5').update(str).digest('hex');
};

export const isLoggedIn = (req) => {
  return req.session && req.session.user;
};

export const getUserRole = (req) => {
  return req.session?.user?.grupo_nome || null;
};

export const getCurrentUser = (req) => {
  return req.session?.user?.login || null;
};

export const normalizeGroup = (grupo) => {
  return String(grupo || '').trim().toUpperCase();
};

export const htmlEscape = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export const toId = (id) => {
  if (!id) return id;
  if (typeof id === 'number') return id;
  if (id instanceof ObjectId) return id;

  const strId = String(id).trim();

  // Try parsing as integer
  const num = parseInt(strId, 10);
  if (!isNaN(num) && String(num) === strId) {
    return num;
  }

  // Try converting to ObjectId
  if (/^[a-fA-F0-9]{24}$/.test(strId)) {
    try {
      return new ObjectId(strId);
    } catch (e) {
      return strId;
    }
  }

  return strId;
};

export const toObjectId = (id) => {
  if (!id || id instanceof ObjectId) return id;
  try {
    return new ObjectId(id);
  } catch (e) {
    return id;
  }
};
