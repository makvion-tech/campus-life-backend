const prisma = require('../../config/database');

const include = {
  owner: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.vendor_profiles.findMany({ where, orderBy, skip, take, include }),
    prisma.vendor_profiles.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.vendor_profiles.findUnique({ where: { id }, include });
const findByOwner = (ownerId) => prisma.vendor_profiles.findUnique({ where: { owner_id: ownerId }, include });
const create = (data) => prisma.vendor_profiles.create({ data, include });
const update = (id, data) => prisma.vendor_profiles.update({ where: { id }, data, include });

module.exports = { findMany, findById, findByOwner, create, update };
