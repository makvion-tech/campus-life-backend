const service = require('./studyGroups.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const paged = (handler, message) => async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await handler(req, { skip, limit });
  sendSuccess(res, { message, data: items, meta: buildMeta(page, limit, total) });
};

const list = paged((req, p) => service.list(req.user, req.query, p), 'Study groups retrieved successfully');
const listMine = paged((req, p) => service.listMine(req.user, req.query, p), 'Your study groups retrieved successfully');
const listMembers = paged((req, p) => service.listMembers(req.user, req.params.id, p), 'Members retrieved successfully');

const getById = async (req, res) => {
  const group = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Study group retrieved successfully', data: group });
};

const create = async (req, res) => {
  const group = await service.createGroup(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Study group created successfully', data: group });
};

const update = async (req, res) => {
  const group = await service.updateGroup(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Study group updated successfully', data: group });
};

const remove = async (req, res) => {
  await service.deleteGroup(req.user, req.params.id);
  sendSuccess(res, { message: 'Study group deleted successfully' });
};

const join = async (req, res) => {
  const m = await service.join(req.user, req.params.id);
  sendSuccess(res, {
    statusCode: 201,
    message: m.membership_status === 'active' ? 'You have joined the group' : 'Join request sent',
    data: { group_id: m.group_id, student_id: m.student_id, membership_status: m.membership_status },
  });
};

const leave = async (req, res) => {
  await service.leave(req.user, req.params.id);
  sendSuccess(res, { message: 'You have left the group' });
};

module.exports = { list, listMine, listMembers, getById, create, update, remove, join, leave };
