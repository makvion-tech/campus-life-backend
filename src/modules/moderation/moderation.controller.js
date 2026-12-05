const service = require('./moderation.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const createReport = async (req, res) => {
  const report = await service.createReport(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Report submitted successfully', data: report });
};

const listReports = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listReports(req.query, { skip, limit });
  sendSuccess(res, { message: 'Reports retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getReport = async (req, res) => {
  const report = await service.getReport(req.params.id);
  sendSuccess(res, { message: 'Report retrieved successfully', data: report });
};

const updateReportStatus = async (req, res) => {
  const report = await service.updateReportStatus(req.params.id, req.body.status);
  sendSuccess(res, { message: 'Report status updated successfully', data: report });
};

const listActions = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listActions(req.query, { skip, limit });
  sendSuccess(res, { message: 'Moderation records retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const recordAction = async (req, res) => {
  const action = await service.recordAction(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Moderation action recorded successfully', data: action });
};

module.exports = { createReport, listReports, getReport, updateReportStatus, listActions, recordAction };
