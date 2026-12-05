const service = require('./organizations.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const paged = (handler, message) => async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await handler(req, { skip, limit });
  sendSuccess(res, { message, data: items, meta: buildMeta(page, limit, total) });
};

const list = paged((req, p) => service.list(req.user, req.query, p), 'Organizations retrieved successfully');
const listMine = paged((req, p) => service.listMine(req.user, req.query, p), 'Your organizations retrieved successfully');
const listMembers = paged((req, p) => service.listMembers(req.user, req.params.id, p), 'Members retrieved successfully');

const getById = async (req, res) => {
  const org = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Organization retrieved successfully', data: org });
};

const create = async (req, res) => {
  const org = await service.createOrganization(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Organization created successfully', data: org });
};

const update = async (req, res) => {
  const org = await service.updateOrganization(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Organization updated successfully', data: org });
};

const remove = async (req, res) => {
  await service.deleteOrganization(req.user, req.params.id);
  sendSuccess(res, { message: 'Organization deleted successfully' });
};

const join = async (req, res) => {
  const m = await service.join(req.user, req.params.id);
  sendSuccess(res, {
    statusCode: 201,
    message: m.membership_status === 'active' ? 'You have joined the organization' : 'Join request sent',
    data: {
      organization_id: m.organization_id,
      student_id: m.student_id,
      role: m.role,
      membership_status: m.membership_status,
    },
  });
};

const leave = async (req, res) => {
  await service.leave(req.user, req.params.id);
  sendSuccess(res, { message: 'You have left the organization' });
};

module.exports = { list, listMine, listMembers, getById, create, update, remove, join, leave };
