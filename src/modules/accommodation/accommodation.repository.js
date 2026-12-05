const prisma = require('../../config/database');

// Only public owner fields are returned (no email or phone).
const include = {
  images: { select: { id: true, storage_path: true } },
  owner: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.accommodations.findMany({ where, orderBy, skip, take, include }),
    prisma.accommodations.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.accommodations.findUnique({ where: { id }, include });

// The listing and its images are created in one atomic operation.
const create = ({ images = [], ...data }) =>
  prisma.accommodations.create({
    data: { ...data, images: { create: images.map((storage_path) => ({ storage_path })) } },
    include,
  });

// When "images" is provided, the old images are replaced with the new list.
const update = (id, { images, ...data }) =>
  prisma.accommodations.update({
    where: { id },
    data: {
      ...data,
      ...(images !== undefined && {
        images: { deleteMany: {}, create: images.map((storage_path) => ({ storage_path })) },
      }),
    },
    include,
  });

const remove = (id) => prisma.accommodations.delete({ where: { id } });

module.exports = { findMany, findById, create, update, remove };