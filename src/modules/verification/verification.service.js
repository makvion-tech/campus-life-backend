const repository = require('./verification.repository');
const supabaseAdmin = require('../../config/supabase');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');

const BUCKET = 'verification-documents';

const submit = async (auth, user, input) => {
  const path = input.document_path;

  // The file must be inside the student's own folder: <supabase-user-id>/<file name>
  if (!path.startsWith(`${auth.authUserId}/`) || path.includes('..')) {
    throw new ApiError(400, 'Invalid document path');
  }

  const existing = await repository.findPendingOrApproved(user.id);
  if (existing) {
    if (existing.status === 'approved') {
      throw new ApiError(409, 'You are already verified');
    }
    throw new ApiError(409, 'You already have a pending verification request');
  }

  return repository.create({ student_id: user.id, document_path: path });
};

const getMine = async (user) => {
  const latest = await repository.findLatestByStudent(user.id);
  return latest || { status: 'not_submitted' };
};

// An admin only handles requests from students of their own university.
const findManageable = async (admin, id) => {
  const request = await repository.findById(id);
  // 404, not 403, so admins can't probe other universities' requests
  if (!request || request.student.university_id !== admin.university_id) {
    throw new ApiError(404, 'Verification request not found');
  }
  return request;
};

const listForAdmin = async (admin, query) => {
  const { page, limit, skip } = getPagination(query);
  const where = { student: { university_id: admin.university_id } };
  if (query.status) where.status = query.status;
  const { items, total } = await repository.list(where, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const getForAdmin = async (admin, id) => {
  const request = await findManageable(admin, id);

  // The document bucket is private, so give the admin a temporary link (10 minutes).
  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(request.document_path, 600);

  return { ...request, document_url: error || !data ? null : data.signedUrl };
};

const review = async (admin, id, input) => {
  const existing = await findManageable(admin, id);
  if (existing.status !== 'pending') {
    throw new ApiError(409, 'This request has already been reviewed');
  }

  const approved = input.status === 'approved';

  const updated = await repository.review(
    id,
    {
      status: input.status,
      review_note: input.review_note || null,
      reviewed_by: admin.id,
      reviewed_at: new Date(),
    },
    {
      userId: existing.student_id,
      title: approved ? 'Verification approved' : 'Verification rejected',
      message: approved
        ? 'Your student verification has been approved.'
        : `Your verification was rejected: ${input.review_note}`,
      type: 'verification',
      referenceId: id,
    }
  );

  if (!updated) throw new ApiError(409, 'This request has already been reviewed');
  return updated;
};

module.exports = { submit, getMine, listForAdmin, getForAdmin, review };