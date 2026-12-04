const prisma = require('../../config/database');

// Only public provider fields are returned (no email or phone).
const serviceInclude = {
  provider: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.service_listings.findMany({ where, orderBy, skip, take, include: serviceInclude }),
    prisma.service_listings.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.service_listings.findUnique({ where: { id }, include: serviceInclude });
const create = (data) => prisma.service_listings.create({ data, include: serviceInclude });
const update = (id, data) => prisma.service_listings.update({ where: { id }, data, include: serviceInclude });
const remove = (id) => prisma.service_listings.delete({ where: { id } });

module.exports = { findMany, findById, create, update, remove };