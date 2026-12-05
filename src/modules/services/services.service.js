const repository = require('./services.repository');
const ApiError = require('../../utils/ApiError');

const buildOrderBy = (sort) => {
  switch (sort) {
    case 'oldest':
      return [{ created_at: 'asc' }];
    case 'price_asc':
      return [{ price: 'asc' }, { created_at: 'desc' }];
    case 'price_desc':
      return [{ price: 'desc' }, { created_at: 'desc' }];
    default:
      return [{ created_at: 'desc' }];
  }
};

const buildBrowseWhere = (q) => {
  const where = { status: 'active' };
  if (q.category) where.category = { equals: q.category, mode: 'insensitive' };
  if (q.min_price !== undefined || q.max_price !== undefined) {
    where.price = {};
    if (q.min_price !== undefined) where.price.gte = Number(q.min_price);
    if (q.max_price !== undefined) where.price.lte = Number(q.max_price);
  }
  if (q.search) {
    where.OR = [
      { title: { contains: q.search, mode: 'insensitive' } },
      { description: { contains: q.search, mode: 'insensitive' } },
    ];
  }
  return where;
};

const list = (query, { skip, limit }) =>
  repository.findMany({
    where: buildBrowseWhere(query),
    orderBy: buildOrderBy(query.sort),
    skip,
    take: limit,
  });

const listMine = (user, query, { skip, limit }) => {
  const where = { provider_id: user.id };
  if (query.status) where.status = query.status;
  return repository.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take: limit });
};

const getById = async (user, id) => {
  const service = await repository.findById(id);
  if (!service) throw new ApiError(404, 'Service not found');
  const isOwner = service.provider_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (service.status !== 'active' && !isOwner && !isAdmin) throw new ApiError(404, 'Service not found');
  return service;
};

const getOwnedService = async (user, id) => {
  const service = await repository.findById(id);
  if (!service) throw new ApiError(404, 'Service not found');
  if (service.provider_id !== user.id) throw new ApiError(403, 'You can only modify your own service listings');
  if (service.status === 'hidden') throw new ApiError(403, 'This listing has been hidden by moderators');
  return service;
};

// provider_id always comes from the verified user, never from the request body.
const createService = (user, input) => repository.create({ ...input, provider_id: user.id, status: 'active' });

const updateService = async (user, id, input) => {
  await getOwnedService(user, id);
  return repository.update(id, input);
};

const deleteService = async (user, id) => {
  await getOwnedService(user, id);
  await repository.remove(id);
};

module.exports = { list, listMine, getById, createService, updateService, deleteService };