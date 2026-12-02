import fs from 'node:fs';
import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import * as service from './document.service.js';
import {
  createDocumentSchema,
  documentListQuerySchema,
} from './document.validators.js';
import {
  removeUploadedFile,
  verifyDocumentUpload,
} from './document.storage.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      'Validation failed',
      422,
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

function parseId(value) {
  if (!mongoose.isValidObjectId(value)) throw new AppError('Invalid document ID', 400);
  return value;
}

async function removeRejectedUpload(filePath) {
  try {
    await removeUploadedFile(filePath);
  } catch (error) {
    logger.error({ err: error }, 'Failed to remove rejected document upload');
  }
}

export async function listDocuments(request, response) {
  const query = parse(documentListQuerySchema, request.query);
  const data = await service.listDocuments(request.user, query);
  response.json({ success: true, message: 'Request successful', data });
}

export async function createDocument(request, response) {
  if (!request.file) throw new AppError('A document file is required', 422);

  try {
    const input = parse(createDocumentSchema, request.body);
    const verifiedType = await verifyDocumentUpload(request.file);
    const document = await service.createDocument(input, request.file, verifiedType, request.user);
    response.status(201).json({
      success: true,
      message: 'Document uploaded',
      data: { document },
    });
  } catch (error) {
    await removeRejectedUpload(request.file.path);
    throw error;
  }
}

export async function downloadDocument(request, response, next) {
  const document = await service.getDocumentForDownload(
    parseId(request.params.id),
    request.user,
  );
  const fallbackName = document.originalName
    .replace(/[^\x20-\x7e]|["\\/;]/g, '_')
    .slice(0, 255) || 'document';
  const encodedName = encodeURIComponent(document.originalName).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  response.set({
    'Content-Type': document.mimeType,
    'Content-Length': String(document.size),
    'Content-Disposition': `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });

  const stream = fs.createReadStream(document.filePath);
  stream.on('error', (error) => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    next(error);
  });
  stream.pipe(response);
}
