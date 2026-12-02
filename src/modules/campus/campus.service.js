import { AppError } from '../../utils/errors.js';
import { Department } from '../academic/academic.model.js';
import { User } from '../users/user.model.js';
import {
  Announcement,
  CampusEvent,
  Complaint,
  InventoryItem,
  LibraryItem,
  TransportRoute,
} from './campus.model.js';

const campusManagers = ['admin', 'principal', 'vice_principal'];
const announcementManagers = [...campusManagers, 'hod'];
const complaintManagers = [...campusManagers, 'hod'];

function isCampusManager(user) {
  return campusManagers.includes(user.role);
}

function isComplaintManager(user) {
  return complaintManagers.includes(user.role);
}

function pagination(query) {
  return {
    skip: (query.page - 1) * query.limit,
    limit: query.limit,
  };
}

function pageResult(items, total, query) {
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

function plain(value) {
  return value?.toObject ? value.toObject() : value;
}

function withoutField(value, field) {
  const result = plain(value);
  if (!result) return result;
  delete result[field];
  return result;
}

function noLongerAvailable(message) {
  throw new AppError(message, 409);
}

export async function listLibraryItems(user, query) {
  const filter = {};
  if (query.status === 'inactive' && !isCampusManager(user)) {
    throw new AppError('Only campus managers can view inactive library items', 403);
  }
  if (query.status) filter.status = query.status;
  else filter.status = 'active';
  if (query.category) filter.category = query.category;
  const [items, total] = await Promise.all([
    LibraryItem.find(filter)
      .select('-loans')
      .sort({ title: 1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    LibraryItem.countDocuments(filter),
  ]);
  return pageResult(items, total, query);
}

export async function createLibraryItem(input, user) {
  const item = await LibraryItem.create({
    code: input.code,
    title: input.title,
    author: input.author,
    category: input.category,
    totalCopies: input.copies,
    availableCopies: input.copies,
    createdBy: user._id,
    updatedBy: user._id,
  });
  return withoutField(item, 'loans');
}

export async function updateLibraryItem(id, input, user) {
  const item = await LibraryItem.findByIdAndUpdate(
    id,
    { $set: { ...input, updatedBy: user._id } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) throw new AppError('Library item not found', 404);
  return withoutField(item, 'loans');
}

export async function addLibraryCopies(id, copies, user) {
  const item = await LibraryItem.findOneAndUpdate(
    { _id: id, status: 'active', totalCopies: { $lte: 10000 - copies } },
    {
      $inc: { totalCopies: copies, availableCopies: copies },
      $set: { updatedBy: user._id },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) {
    if (!await LibraryItem.exists({ _id: id })) throw new AppError('Library item not found', 404);
    noLongerAvailable('Library copy limit would be exceeded or the item is inactive');
  }
  return withoutField(item, 'loans');
}

export async function listLibraryLoans(user, query) {
  const match = {};
  if (!isCampusManager(user)) match['loans.user'] = user._id;
  if (query.status) match['loans.status'] = query.status;
  const pipeline = [
    { $match: match },
    { $unwind: '$loans' },
    ...(!isCampusManager(user) ? [{ $match: { 'loans.user': user._id } }] : []),
    ...(query.status ? [{ $match: { 'loans.status': query.status } }] : []),
    { $sort: { 'loans.requestedAt': -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: pagination(query).skip },
          { $limit: query.limit },
          {
            $lookup: {
              from: User.collection.name,
              localField: 'loans.user',
              foreignField: '_id',
              as: 'borrower',
            },
          },
          {
            $project: {
              itemId: '$_id',
              code: 1,
              title: 1,
              author: 1,
              loan: '$loans',
              borrower: { $arrayElemAt: ['$borrower', 0] },
            },
          },
          { $project: { 'borrower.passwordHash': 0, 'borrower.passwordResetTokenHash': 0 } },
        ],
        total: [{ $count: 'value' }],
      },
    },
  ];
  const [result = { items: [], total: [] }] = await LibraryItem.aggregate(pipeline);
  return pageResult(
    result.items.map((row) => ({
      itemId: row.itemId,
      code: row.code,
      title: row.title,
      author: row.author,
      loan: row.loan,
      borrower: row.borrower
        ? { _id: row.borrower._id, name: row.borrower.name, role: row.borrower.role }
        : null,
    })),
    result.total[0]?.value || 0,
    query,
  );
}

export async function requestLibraryLoan(id, user) {
  if (!['student', 'teacher'].includes(user.role)) {
    throw new AppError('Only students and teachers can request library loans', 403);
  }
  const item = await LibraryItem.findOneAndUpdate(
    {
      _id: id,
      status: 'active',
      loans: {
        $not: {
          $elemMatch: {
            user: user._id,
            status: { $in: ['requested', 'issued', 'return_requested'] },
          },
        },
      },
    },
    { $push: { loans: { user: user._id, status: 'requested' } } },
    { returnDocument: 'after' },
  );
  if (!item) {
    if (!await LibraryItem.exists({ _id: id })) throw new AppError('Library item not found', 404);
    noLongerAvailable('A pending or active loan already exists for this item');
  }
  return withoutField(item, 'loans');
}

export async function requestLibraryReturn(itemId, loanId, user) {
  const item = await LibraryItem.findOneAndUpdate(
    {
      _id: itemId,
      loans: { $elemMatch: { _id: loanId, user: user._id, status: 'issued' } },
    },
    { $set: { 'loans.$.status': 'return_requested' } },
    { returnDocument: 'after' },
  );
  if (!item) throw new AppError('Active library loan not found', 404);
  return withoutField(item, 'loans');
}

export async function reviewLibraryLoan(itemId, loanId, input, user) {
  let filter;
  const changes = {
    'loans.$.reviewedBy': user._id,
    'loans.$.reviewNote': input.note,
  };
  const update = { $set: changes };
  if (input.status === 'issued') {
    filter = {
      _id: itemId,
      status: 'active',
      availableCopies: { $gt: 0 },
      loans: { $elemMatch: { _id: loanId, status: 'requested' } },
    };
    update.$inc = { availableCopies: -1 };
    update.$set['loans.$.status'] = 'issued';
    update.$set['loans.$.issuedBy'] = user._id;
    update.$set['loans.$.issuedAt'] = new Date();
    update.$set['loans.$.dueAt'] = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  } else if (input.status === 'returned') {
    filter = {
      _id: itemId,
      loans: { $elemMatch: { _id: loanId, status: 'return_requested' } },
    };
    update.$inc = { availableCopies: 1 };
    update.$set['loans.$.status'] = 'returned';
    update.$set['loans.$.returnedAt'] = new Date();
  } else {
    filter = {
      _id: itemId,
      loans: { $elemMatch: { _id: loanId, status: 'requested' } },
    };
    update.$set['loans.$.status'] = 'rejected';
  }
  const item = await LibraryItem.findOneAndUpdate(filter, update, { returnDocument: 'after' });
  if (!item) throw new AppError('Loan request is no longer reviewable or no copy is available', 409);
  return withoutField(item, 'loans');
}

export async function createTransportRoute(input, user) {
  const route = await TransportRoute.create({
    ...input,
    stops: input.stops.sort((left, right) => left.order - right.order),
    availableSeats: input.capacity,
    createdBy: user._id,
    updatedBy: user._id,
  });
  return withoutField(route, 'assignments');
}

export async function listTransportRoutes(user, query) {
  const filter = {};
  if (query.status && isCampusManager(user)) filter.status = query.status;
  else if (!isCampusManager(user) || !query.status) filter.status = 'active';
  const [routes, total] = await Promise.all([
    TransportRoute.find(filter)
      .select('-assignments')
      .sort({ name: 1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    TransportRoute.countDocuments(filter),
  ]);
  return pageResult(routes, total, query);
}

export async function updateTransportRoute(id, input, user) {
  const filter = { _id: id };
  if (input.status === 'inactive') {
    filter.assignments = { $not: { $elemMatch: { status: 'active' } } };
  }
  const updated = await TransportRoute.findOneAndUpdate(
    filter,
    { $set: { ...input, updatedBy: user._id } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) {
    const route = await TransportRoute.findById(id).select('assignments').lean();
    if (!route) throw new AppError('Transport route not found', 404);
    if (
      input.status === 'inactive' &&
      route.assignments.some((assignment) => assignment.status === 'active')
    ) {
      throw new AppError('Cancel active assignments before deactivating this route', 409);
    }
    throw new AppError('Transport route could not be updated', 409);
  }
  return withoutField(updated, 'assignments');
}

export async function assignTransportRoute(id, user) {
  if (!['student', 'teacher'].includes(user.role)) {
    throw new AppError('Only students and teachers can self-assign to transport', 403);
  }
  const route = await TransportRoute.findOneAndUpdate(
    {
      _id: id,
      status: 'active',
      availableSeats: { $gt: 0 },
      assignments: {
        $not: { $elemMatch: { user: user._id, status: 'active' } },
      },
    },
    {
      $inc: { availableSeats: -1 },
      $push: { assignments: { user: user._id, status: 'active' } },
    },
    { returnDocument: 'after' },
  );
  if (!route) {
    if (!await TransportRoute.exists({ _id: id })) throw new AppError('Transport route not found', 404);
    noLongerAvailable('Route is full, inactive, or already assigned to this user');
  }
  return withoutField(route, 'assignments');
}

export async function cancelTransportAssignment(id, user) {
  const route = await TransportRoute.findOneAndUpdate(
    {
      _id: id,
      assignments: { $elemMatch: { user: user._id, status: 'active' } },
    },
    {
      $inc: { availableSeats: 1 },
      $set: { 'assignments.$.status': 'cancelled', 'assignments.$.cancelledAt': new Date() },
    },
    { returnDocument: 'after' },
  );
  if (!route) throw new AppError('Active transport assignment not found', 404);
  return withoutField(route, 'assignments');
}

export async function listTransportAssignments(user, query) {
  const match = {};
  if (!isCampusManager(user)) match['assignments.user'] = user._id;
  if (query.status) match['assignments.status'] = query.status;
  const [result = { items: [], total: [] }] = await TransportRoute.aggregate([
    { $match: match },
    { $unwind: '$assignments' },
    ...(!isCampusManager(user) ? [{ $match: { 'assignments.user': user._id } }] : []),
    ...(query.status ? [{ $match: { 'assignments.status': query.status } }] : []),
    { $sort: { 'assignments.assignedAt': -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: pagination(query).skip },
          { $limit: query.limit },
          {
            $lookup: {
              from: User.collection.name,
              localField: 'assignments.user',
              foreignField: '_id',
              as: 'assignee',
            },
          },
          {
            $project: {
              routeId: '$_id',
              routeCode: '$code',
              routeName: '$name',
              departureTime: 1,
              assignment: '$assignments',
              assignee: { $arrayElemAt: ['$assignee', 0] },
            },
          },
        ],
        total: [{ $count: 'value' }],
      },
    },
  ]);
  return pageResult(
    result.items.map((row) => ({
      routeId: row.routeId,
      routeCode: row.routeCode,
      routeName: row.routeName,
      departureTime: row.departureTime,
      assignment: row.assignment,
      assignee: row.assignee
        ? { _id: row.assignee._id, name: row.assignee.name, role: row.assignee.role }
        : null,
    })),
    result.total[0]?.value || 0,
    query,
  );
}

export async function listInventoryItems(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  else filter.status = 'active';
  const [items, total] = await Promise.all([
    InventoryItem.find(filter)
      .select('-movements')
      .sort({ name: 1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    InventoryItem.countDocuments(filter),
  ]);
  return pageResult(items, total, query);
}

export async function createInventoryItem(input, user) {
  const item = await InventoryItem.create({
    ...input,
    createdBy: user._id,
    updatedBy: user._id,
  });
  return withoutField(item, 'movements');
}

export async function updateInventoryItem(id, input, user) {
  const item = await InventoryItem.findByIdAndUpdate(
    id,
    { $set: { ...input, updatedBy: user._id } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) throw new AppError('Inventory item not found', 404);
  return withoutField(item, 'movements');
}

export async function createInventoryMovement(id, input, user) {
  let issuedTo = null;
  if (input.issuedToUserId) {
    const recipient = await User.findOne({ _id: input.issuedToUserId, status: 'active' })
      .select('_id')
      .lean();
    if (!recipient) throw new AppError('Active inventory recipient not found', 404);
    issuedTo = recipient._id;
  }
  const change = input.direction === 'receive' ? input.quantity : -input.quantity;
  const filter = {
    _id: id,
    status: 'active',
    ...(change < 0
      ? { quantityOnHand: { $gte: input.quantity } }
      : { quantityOnHand: { $lte: 1000000000 - input.quantity } }),
  };
  const item = await InventoryItem.findOneAndUpdate(
    filter,
    {
      $inc: { quantityOnHand: change },
      $push: {
        movements: {
          direction: input.direction,
          quantity: input.quantity,
          reason: input.reason,
          issuedTo,
          actor: user._id,
        },
      },
      $set: { updatedBy: user._id },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) {
    if (!await InventoryItem.exists({ _id: id })) throw new AppError('Inventory item not found', 404);
    noLongerAvailable('Inventory item is inactive, over the stock limit, or has insufficient stock');
  }
  return withoutField(item, 'movements');
}

export async function listInventoryMovements(user, query) {
  const match = {};
  const ownIssuedItems = user.role === 'student' || user.role === 'teacher';
  if (ownIssuedItems) match['movements.issuedTo'] = user._id;
  if (query.status) match['movements.direction'] = query.status;
  const pipeline = [
    { $match: match },
    { $unwind: '$movements' },
    ...(ownIssuedItems ? [{ $match: { 'movements.issuedTo': user._id } }] : []),
    ...(query.status ? [{ $match: { 'movements.direction': query.status } }] : []),
    { $sort: { 'movements.createdAt': -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: pagination(query).skip },
          { $limit: query.limit },
          {
            $lookup: {
              from: User.collection.name,
              localField: 'movements.actor',
              foreignField: '_id',
              as: 'actor',
            },
          },
          {
            $lookup: {
              from: User.collection.name,
              localField: 'movements.issuedTo',
              foreignField: '_id',
              as: 'recipient',
            },
          },
          {
            $project: {
              itemId: '$_id',
              sku: 1,
              itemName: '$name',
              movement: '$movements',
              actor: { $arrayElemAt: ['$actor', 0] },
              recipient: { $arrayElemAt: ['$recipient', 0] },
            },
          },
        ],
        total: [{ $count: 'value' }],
      },
    },
  ];
  const [result = { items: [], total: [] }] = await InventoryItem.aggregate(pipeline);
  return pageResult(
    result.items.map((row) => ({
      itemId: row.itemId,
      sku: row.sku,
      itemName: row.itemName,
      movement: row.movement,
      actor: row.actor ? { _id: row.actor._id, name: row.actor.name, role: row.actor.role } : null,
      recipient: row.recipient
        ? { _id: row.recipient._id, name: row.recipient.name, role: row.recipient.role }
        : null,
    })),
    result.total[0]?.value || 0,
    query,
  );
}

function complaintFilterFor(user) {
  if (campusManagers.includes(user.role)) return {};
  if (user.role === 'hod') {
    if (!user.department) throw new AppError('HOD department is not configured', 403);
    return { department: user.department };
  }
  return { requester: user._id };
}

function canReviewComplaint(user, complaint) {
  if (campusManagers.includes(user.role)) return true;
  return user.role === 'hod' && user.department && String(user.department) === String(complaint.department);
}

export async function listComplaints(user, query) {
  if (user.role === 'hod' && !user.department) {
    throw new AppError('HOD department is not configured', 403);
  }
  const filter = complaintFilterFor(user);
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  const [items, total] = await Promise.all([
    Complaint.find(filter)
      .populate('requester', 'name role')
      .populate('department', 'name code')
      .sort({ createdAt: -1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);
  return pageResult(items, total, query);
}

export async function createComplaint(input, user) {
  const complaint = await Complaint.create({
    ...input,
    requester: user._id,
    department: user.department || null,
    history: [{ status: 'submitted', actor: user._id }],
  });
  return complaint;
}

export async function getComplaint(id, user) {
  const complaint = await Complaint.findById(id)
    .populate('requester', 'name role')
    .populate('department', 'name code')
    .lean();
  if (!complaint) throw new AppError('Complaint not found', 404);
  const owner = String(complaint.requester._id) === String(user._id);
  if (!owner && (!isComplaintManager(user) || !canReviewComplaint(user, complaint))) {
    throw new AppError('Complaint not found', 404);
  }
  return complaint;
}

export async function reviewComplaint(id, input, user) {
  const existing = await Complaint.findById(id).select('status department').lean();
  if (!existing) throw new AppError('Complaint not found', 404);
  if (!canReviewComplaint(user, existing)) {
    throw new AppError('You do not have permission to review this complaint', 403);
  }
  const validFrom = input.status === 'under_review' ? ['submitted'] : ['under_review'];
  const complaint = await Complaint.findOneAndUpdate(
    { _id: id, status: { $in: validFrom } },
    {
      $set: { status: input.status },
      $push: { history: { status: input.status, note: input.note, actor: user._id } },
    },
    { returnDocument: 'after', runValidators: true },
  )
    .populate('requester', 'name role')
    .populate('department', 'name code')
    .lean();
  if (!complaint) throw new AppError('Complaint status changed; reload before reviewing', 409);
  return complaint;
}

function presentEvent(event) {
  const result = plain(event);
  if (!result) return result;
  result.registrationCount = result.registrations?.length || 0;
  delete result.registrations;
  return result;
}

function eventAudienceFilter(user) {
  return {
    $or: [
      { audienceRoles: { $size: 0 } },
      { audienceRoles: user.role },
    ],
  };
}

export async function listEvents(user, query) {
  const filter = isCampusManager(user)
    ? {}
    : { status: 'published', ...eventAudienceFilter(user) };
  if (query.status && isCampusManager(user)) filter.status = query.status;
  if (query.category) filter.category = query.category;
  const [events, total] = await Promise.all([
    CampusEvent.find(filter)
      .sort({ startsAt: 1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    CampusEvent.countDocuments(filter),
  ]);
  return pageResult(events.map(presentEvent), total, query);
}

export async function createEvent(input, user) {
  const event = await CampusEvent.create({
    ...input,
    startsAt: new Date(input.startsAt),
    endsAt: new Date(input.endsAt),
    status: 'published',
    createdBy: user._id,
    updatedBy: user._id,
  });
  return presentEvent(event);
}

export async function updateEvent(id, input, user) {
  const event = await CampusEvent.findByIdAndUpdate(
    id,
    { $set: { ...input, updatedBy: user._id } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!event) throw new AppError('Event not found', 404);
  return presentEvent(event);
}

export async function registerForEvent(id, user) {
  const filter = {
    _id: id,
    status: 'published',
    registrations: { $not: { $elemMatch: { user: user._id } } },
    ...eventAudienceFilter(user),
  };
  filter.$and = [{
    $or: [
      { $expr: { $lt: [{ $size: '$registrations' }, '$capacity'] } },
    ],
  }];
  const event = await CampusEvent.findOneAndUpdate(
    filter,
    { $push: { registrations: { user: user._id } } },
    { returnDocument: 'after' },
  );
  if (!event) {
    if (!await CampusEvent.exists({ _id: id })) throw new AppError('Event not found', 404);
    noLongerAvailable('Event is full, not open for registration, or already registered');
  }
  return presentEvent(event);
}

export async function unregisterFromEvent(id, user) {
  const event = await CampusEvent.findOneAndUpdate(
    { _id: id, registrations: { $elemMatch: { user: user._id } } },
    { $pull: { registrations: { user: user._id } } },
    { returnDocument: 'after' },
  );
  if (!event) throw new AppError('Event registration not found', 404);
  return presentEvent(event);
}

export async function createAnnouncement(input, user) {
  let audienceDepartment = input.departmentId || null;
  if (user.role === 'hod') {
    if (!user.department) throw new AppError('HOD department is not configured', 403);
    if (audienceDepartment && String(audienceDepartment) !== String(user.department)) {
      throw new AppError('HODs can only target their assigned department', 403);
    }
    audienceDepartment = user.department;
  }
  if (
    audienceDepartment &&
    !await Department.exists({ _id: audienceDepartment, status: 'active' })
  ) {
    throw new AppError('Active department not found', 404);
  }
  const announcement = await Announcement.create({
    title: input.title,
    body: input.body,
    audienceRoles: input.audienceRoles,
    audienceDepartment,
    status: 'draft',
    createdBy: user._id,
    updatedBy: user._id,
  });
  return announcement;
}

export async function publishAnnouncement(id, user) {
  const existing = await Announcement.findById(id).select('status createdBy audienceDepartment').lean();
  if (!existing) throw new AppError('Announcement not found', 404);
  if (
    user.role === 'hod' &&
    (!user.department || String(existing.audienceDepartment) !== String(user.department))
  ) {
    throw new AppError('HODs can only publish announcements for their assigned department', 403);
  }
  if (user.role === 'hod' && String(existing.createdBy) !== String(user._id)) {
    throw new AppError('HODs can only publish their own announcements', 403);
  }
  const announcement = await Announcement.findOneAndUpdate(
    { _id: id, status: 'draft' },
    {
      $set: { status: 'published', publishedAt: new Date(), updatedBy: user._id },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!announcement) throw new AppError('Announcement is no longer a draft', 409);
  return announcement;
}

export async function listAnnouncements(user, query) {
  let filter;
  if (query.mine === 'true' && announcementManagers.includes(user.role)) {
    filter = { createdBy: user._id };
    if (user.role === 'hod') filter.audienceDepartment = user.department;
  } else {
    filter = {
      status: 'published',
      $and: [
        {
          $or: [
            { audienceRoles: { $size: 0 } },
            { audienceRoles: user.role },
          ],
        },
        {
          $or: [
            { audienceDepartment: null },
            ...(user.department ? [{ audienceDepartment: user.department }] : []),
          ],
        },
      ],
    };
  }
  const [items, total] = await Promise.all([
    Announcement.find(filter)
      .populate('createdBy', 'name role')
      .populate('audienceDepartment', 'name code')
      .sort({ publishedAt: -1, createdAt: -1, _id: 1 })
      .skip(pagination(query).skip)
      .limit(query.limit)
      .lean(),
    Announcement.countDocuments(filter),
  ]);
  return pageResult(items, total, query);
}
