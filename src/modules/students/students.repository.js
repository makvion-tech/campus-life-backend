const prisma = require('../../config/database');

// Only these fields are ever shown to other students.
const publicSelect = {
  id: true,
  full_name: true,
  avatar_path: true,
  department: true,
  faculty: true,
  level: true,
  bio: true,
};

const findByAuthUserId = (authUserId) =>
  prisma.profiles.findUnique({
    where: { auth_user_id: authUserId },
    include: { roles: true },
  });

const findPublic = (where) => prisma.profiles.findFirst({ where, select: publicSelect });

// Creating the profile and its default "student" role happens in one atomic operation.
const create = (data) =>
  prisma.profiles.create({
    data: { ...data, roles: { create: { role: 'student' } } },
    include: { roles: true },
  });

const update = (id, data) =>
  prisma.profiles.update({
    where: { id },
    data,
    include: { roles: true },
  });

module.exports = { findByAuthUserId, findPublic, create, update };
