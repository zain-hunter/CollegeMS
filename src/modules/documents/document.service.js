import path from 'node:path';
import { AppError } from '../../utils/errors.js';
import { User } from '../users/user.model.js';
import { DocumentRecord } from './document.model.js';
import { privateUploadDirectory } from './document.storage.js';

const institutionManagers = ['admin', 'principal', 'vice_principal'];
const departmentManagerCategories = ['academic', 'certificate', 'identity', 'other'];
const roleCategories = Object.freeze({
  admission_officer: ['admission'],
  accountant: ['finance'],
  exam_officer: ['academic', 'certificate'],
  hr_officer: ['employment'],
});

function sameId(left, right) {
  return String(left) === String(right);
}

function documentReadFilter(user) {
  if (institutionManagers.includes(user.role)) return {};

  const alternatives = [{ owner: user._id }];
  if (user.role === 'hod' && user.department) {
    alternatives.push({
      department: user.department,
      category: { $in: departmentManagerCategories },
    });
  }
  if (roleCategories[user.role]) {
    alternatives.push({ category: { $in: roleCategories[user.role] } });
  }
  return { $or: alternatives };
}

function canReadDocument(document, user) {
  if (institutionManagers.includes(user.role) || sameId(document.owner, user._id)) return true;
  if (
    user.role === 'hod' &&
    user.department &&
    sameId(document.department, user.department) &&
    departmentManagerCategories.includes(document.category)
  ) {
    return true;
  }
  return roleCategories[user.role]?.includes(document.category) ?? false;
}

function sanitizeOriginalName(originalName) {
  const filename = path.basename(originalName.replace(/[\\/]/g, '/'))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 255);
  return filename || 'document';
}

export async function listDocuments(user, query) {
  const filter = documentReadFilter(user);
  if (query.category) filter.category = query.category;
  if (query.ownerUserId) filter.owner = query.ownerUserId;

  const [items, total] = await Promise.all([
    DocumentRecord.find(filter)
      .select('-storageKey')
      .populate('owner', 'name role')
      .populate('uploadedBy', 'name role')
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    DocumentRecord.countDocuments(filter),
  ]);
  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function createDocument(input, file, verifiedType, user) {
  const targetUserId = input.ownerUserId || user._id;
  const ownerIsDifferent = !sameId(targetUserId, user._id);
  let owner = user;

  if (ownerIsDifferent) {
    owner = await User.findOne({
      _id: targetUserId,
      status: 'active',
    }).select('_id department').lean();
    if (!owner) throw new AppError('Active document owner not found', 404);

    if (user.role === 'hod') {
      if (
        !user.department ||
        !owner.department ||
        !sameId(owner.department, user.department) ||
        !departmentManagerCategories.includes(input.category)
      ) {
        throw new AppError(
          'HODs can only upload academic, certificate, identity, or other documents for users in their department',
          403,
        );
      }
    } else if (
      !institutionManagers.includes(user.role) &&
      !roleCategories[user.role]?.includes(input.category)
    ) {
      throw new AppError('You cannot upload this document for another user', 403);
    }
  }

  const document = await DocumentRecord.create({
    originalName: sanitizeOriginalName(file.originalname),
    mimeType: verifiedType.mimeType,
    size: file.size,
    storageKey: path.basename(file.filename),
    category: input.category,
    owner: owner._id,
    uploadedBy: user._id,
    department: owner.department || null,
  });
  return document.toJSON();
}

export async function getDocumentForDownload(id, user) {
  const document = await DocumentRecord.findById(id).select('+storageKey').lean();
  if (!document || !canReadDocument(document, user)) {
    throw new AppError('Document not found', 404);
  }

  const filePath = path.resolve(privateUploadDirectory, document.storageKey);
  if (path.dirname(filePath) !== privateUploadDirectory) {
    throw new AppError('Document file is unavailable', 404);
  }
  return {
    filePath,
    originalName: document.originalName,
    mimeType: document.mimeType,
    size: document.size,
  };
}
