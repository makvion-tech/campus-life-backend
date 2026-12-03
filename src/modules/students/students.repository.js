const prisma = require('../../config/database');

const findByAuthUserId = (authUserId) =>
  prisma.profiles.findUnique({
    where: { auth_user_id: authUserId },
    include: { roles: true },
  });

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

module.exports = { findByAuthUserId, create, update };