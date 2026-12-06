const repository = require('./moderation.repository');
const ApiError = require('../../utils/ApiError');
const groupSpaceService = require('../groupSpace/groupSpace.service');

// Every reportable thing: which table it lives in and which column holds its owner.
const TARGETS = {
  post: { model: 'posts', owner: 'author_id' },
  comment: { model: 'comments', owner: 'author_id' },
  marketplace_listing: { model: 'marketplace_listings', owner: 'seller_id' },
  service_listing: { model: 'service_listings', owner: 'provider_id' },
  event: { model: 'events', owner: 'organizer_id' },
  accommodation: { model: 'accommodations', owner: 'owner_id' },
  roommate_listing: { model: 'roommate_listings', owner: 'student_id' },
  study_group: { model: 'study_groups', owner: 'creator_id' },
  organization: { model: 'organizations', owner: 'created_by' },
  food_vendor: { model: 'food_vendors', owner: 'owner_id' },
  opportunity: { model: 'opportunities', owner: 'publisher_id' },
  message: { model: 'messages', owner: 'sender_id' },
  announcement: { model: 'announcements', owner: 'author_id' },
  group_message: { model: 'group_messages', owner: 'sender_id' },
};

// Content types that have a "hidden" status. A hidden item is locked: its owner cannot edit or restore it.
const HIDEABLE = {
  post: 'posts',
  marketplace_listing: 'marketplace_listings',
  service_listing: 'service_listings',
  food_vendor: 'food_vendors',
  accommodation: 'accommodations',
  roommate_listing: 'roommate_listings',
  announcement: 'announcements',
};

const validationError = (field, message) => new ApiError(422, 'Validation failed', [{ field, message }]);

// ---------------------------------------------------------------- reports

const createReport = async (user, input) => {
  let reportedUserId;
  let contentId = null;

  if (input.content_type === 'user') {
    const target = await repository.findProfile(input.reported_user_id);
    if (!target) throw new ApiError(404, 'The reported user was not found');
    reportedUserId = target.id;
  } else {
    const target = TARGETS[input.content_type];
    const select = { [target.owner]: true };
    if (input.content_type === 'message') select.conversation_id = true;
    if (input.content_type === 'group_message') Object.assign(select, { group_type: true, group_id: true });

    const row = await repository.findTarget(target.model, select, input.content_id);
    if (!row) throw new ApiError(404, 'The reported content was not found');

    // Only people in a conversation can report one of its messages.
    if (input.content_type === 'message') {
      const membership = await repository.findConversationMembership(row.conversation_id, user.id);
      if (!membership) throw new ApiError(404, 'The reported content was not found');
    }
    // Only members of a group can report one of its chat messages.
    if (input.content_type === 'group_message') {
      await groupSpaceService.requireMember(user, row.group_type, row.group_id).catch(() => {
        throw new ApiError(404, 'The reported content was not found');
      });
    }
    reportedUserId = row[target.owner];
    contentId = input.content_id;
  }

  if (reportedUserId === user.id) {
    throw validationError('content_id', 'You cannot report your own content or account');
  }

  const duplicate = await repository.findOpenReport({
    reporter_id: user.id,
    content_type: input.content_type,
    content_id: contentId,
    reported_user_id: reportedUserId,
  });
  if (duplicate) throw new ApiError(409, 'You have already reported this and it is still being reviewed');

  // reporter_id comes from the verified user. reported_user_id is looked up, never trusted from the body.
  return repository.createReport({
    reporter_id: user.id,
    reported_user_id: reportedUserId,
    content_type: input.content_type,
    content_id: contentId,
    reason: input.reason,
    status: 'open',
  });
};

const listReports = (query, { skip, limit }) => {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.content_type) where.content_type = query.content_type;
  return repository.findReports({ where, skip, take: limit });
};

const getReport = async (id) => {
  const report = await repository.findReportById(id);
  if (!report) throw new ApiError(404, 'Report not found');
  return report;
};

const updateReportStatus = async (id, status) => {
  const report = await repository.findReportById(id);
  if (!report) throw new ApiError(404, 'Report not found');
  return repository.updateReportStatus(id, status);
};

// ------------------------------------------------------- moderation actions

const listActions = (query, { skip, limit }) => {
  const where = {};
  if (query.action) where.action = query.action;
  if (query.report_id) where.report_id = query.report_id;
  return repository.findActions({ where, skip, take: limit });
};

const applyContentEffect = async (tx, action, target) => {
  const type = target.content_type;
  if (!type || !target.content_id || type === 'user') {
    throw validationError('content_id', 'This action needs a reported content item');
  }
  const config = TARGETS[type];
  const row = await repository.findTarget(config.model, { id: true }, target.content_id, tx);
  if (!row) throw new ApiError(404, 'The content was not found. It may already have been removed');

  if (action === 'hide_content') {
    const model = HIDEABLE[type];
    if (!model) {
      throw validationError('action', 'Hiding is not supported for this content type. Use remove_content instead');
    }
    await repository.setStatus(model, target.content_id, 'hidden', tx);
    return;
  }

  // remove_content: posts keep their row with a "removed" status, everything else is deleted.
  if (type === 'post') {
    await repository.setStatus('posts', target.content_id, 'removed', tx);
  } else {
    await repository.deleteRow(config.model, target.content_id, tx);
  }
};

// The person an action is aimed at: stated directly, or the owner of the targeted content.
const resolveTargetUser = async (tx, target) => {
  if (target.user_id) return target.user_id;
  if (target.content_type && target.content_id && target.content_type !== 'user') {
    const config = TARGETS[target.content_type];
    const row = await repository.findTarget(config.model, { [config.owner]: true }, target.content_id, tx);
    return row ? row[config.owner] : null;
  }
  return null;
};

const recordAction = (admin, input) =>
  repository.transaction(async (tx) => {
    let report = null;
    let target;

    if (input.report_id) {
      report = await repository.findReportById(input.report_id, tx);
      if (!report) throw new ApiError(404, 'Report not found');
      target = { content_type: report.content_type, content_id: report.content_id, user_id: report.reported_user_id };
    } else {
      target = { content_type: input.content_type, content_id: input.content_id, user_id: input.user_id };
    }

    switch (input.action) {
      case 'hide_content':
      case 'remove_content':
        await applyContentEffect(tx, input.action, target);
        break;

      case 'warn_user': {
        const userId = await resolveTargetUser(tx, target);
        if (!userId || !(await repository.findProfile(userId, tx))) throw new ApiError(404, 'User not found');
        await repository.createNotification(
          {
            user_id: userId,
            title: 'Warning from campus moderators',
            message: input.reason || 'Your recent activity broke the community guidelines.',
            type: 'system',
            reference_id: report ? report.id : null,
          },
          tx
        );
        break;
      }

      case 'suspend_user': {
        const userId = await resolveTargetUser(tx, target);
        if (!userId || !(await repository.findProfile(userId, tx))) throw new ApiError(404, 'User not found');
        if (userId === admin.id) throw validationError('action', 'You cannot suspend your own account');
        if (await repository.hasAdminRole(userId, tx)) {
          throw validationError('action', 'Admin accounts cannot be suspended through moderation');
        }
        await repository.suspendProfile(userId, tx);
        break;
      }

      case 'dismiss':
        if (!report) throw validationError('report_id', 'Dismissing needs a report_id');
        break;

      default:
        throw validationError('action', 'Unknown action');
    }

    // The audit record (who, what, when) is written in the same transaction as the effect.
    const saved = await repository.createAction(
      { admin_id: admin.id, report_id: report ? report.id : null, action: input.action, reason: input.reason || null },
      tx
    );
    if (report) {
      await repository.updateReportStatus(report.id, input.action === 'dismiss' ? 'dismissed' : 'resolved', tx);
    }
    return saved;
  });

module.exports = { createReport, listReports, getReport, updateReportStatus, listActions, recordAction };
