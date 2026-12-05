const prisma = require('../../config/database');

const authorSelect = { id: true, full_name: true, avatar_path: true };

// The viewer's own like is included so the feed can show "liked by me" without extra requests.
const postInclude = (viewerId) => ({
  author: { select: authorSelect },
  media: { select: { id: true, storage_path: true } },
  _count: { select: { likes: true, comments: true } },
  likes: { where: { user_id: viewerId }, select: { id: true }, take: 1 },
});

const findPosts = async ({ where, skip, take, viewerId }) => {
  const [items, total] = await prisma.$transaction([
    prisma.posts.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: postInclude(viewerId),
    }),
    prisma.posts.count({ where }),
  ]);
  return { items, total };
};

const findPostById = (id, viewerId) =>
  prisma.posts.findUnique({ where: { id }, include: postInclude(viewerId) });

// The post and its media are created in one atomic operation.
const createPost = ({ media = [], ...data }, viewerId) =>
  prisma.posts.create({
    data: { ...data, media: { create: media.map((storage_path) => ({ storage_path })) } },
    include: postInclude(viewerId),
  });

// When "media" is provided, the old media list is replaced with the new one.
const updatePost = (id, { media, ...data }, viewerId) =>
  prisma.posts.update({
    where: { id },
    data: {
      ...data,
      ...(media !== undefined && {
        media: { deleteMany: {}, create: media.map((storage_path) => ({ storage_path })) },
      }),
    },
    include: postInclude(viewerId),
  });

const deletePost = (id) => prisma.posts.delete({ where: { id } });

// Likes or unlikes in one transaction. The unique (post_id, user_id) constraint
// guarantees a user can never like the same post twice.
const toggleLike = (postId, userId) =>
  prisma.$transaction(async (tx) => {
    const existing = await tx.post_likes.findUnique({
      where: { post_id_user_id: { post_id: postId, user_id: userId } },
    });
    if (existing) {
      await tx.post_likes.delete({ where: { id: existing.id } });
    } else {
      await tx.post_likes.create({ data: { post_id: postId, user_id: userId } });
    }
    const like_count = await tx.post_likes.count({ where: { post_id: postId } });
    return { liked: !existing, like_count };
  });

const countLikes = (postId) => prisma.post_likes.count({ where: { post_id: postId } });

const findComments = async ({ postId, skip, take }) => {
  const where = { post_id: postId };
  const [items, total] = await prisma.$transaction([
    prisma.comments.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'asc' }],
      include: { author: { select: authorSelect } },
    }),
    prisma.comments.count({ where }),
  ]);
  return { items, total };
};

const findCommentById = (id) =>
  prisma.comments.findUnique({ where: { id }, include: { author: { select: authorSelect } } });

const createComment = (data) =>
  prisma.comments.create({ data, include: { author: { select: authorSelect } } });

const updateComment = (id, data) =>
  prisma.comments.update({ where: { id }, data, include: { author: { select: authorSelect } } });

const deleteComment = (id) => prisma.comments.delete({ where: { id } });

module.exports = {
  findPosts,
  findPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  countLikes,
  findComments,
  findCommentById,
  createComment,
  updateComment,
  deleteComment,
};
