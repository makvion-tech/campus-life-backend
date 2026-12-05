const prisma = require('../../config/database');

const vendorInclude = {
  owner: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.food_vendors.findMany({ where, orderBy, skip, take, include: vendorInclude }),
    prisma.food_vendors.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.food_vendors.findUnique({ where: { id }, include: vendorInclude });
const create = (data) => prisma.food_vendors.create({ data, include: vendorInclude });
const update = (id, data) => prisma.food_vendors.update({ where: { id }, data, include: vendorInclude });
const remove = (id) => prisma.food_vendors.delete({ where: { id } });

module.exports = { findMany, findById, create, update, remove };