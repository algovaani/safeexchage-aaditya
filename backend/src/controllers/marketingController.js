import { success, error } from '../utils/response.js';
import { MarketingBanner, MarketingNotice, SupportContact } from '../models/Marketing.js';
import { storedFilePath as storedBannerFilePath } from '../middleware/marketingBannerUpload.js';
import { storedFilePath as storedNoticeFilePath } from '../middleware/marketingNoticeUpload.js';
import { toPublicFileUrl } from '../utils/fileUrl.js';

function toAdminCreatedBy(req) {
  // authMiddleware attaches userId as string
  return req.userId ? String(req.userId) : null;
}

function sortByDefault(field = 'sortOrder') {
  return { sortOrder: 1, createdAt: -1, [field]: 1 };
}

function toPublicSupportContact(row, userCanSeeDetails = false) {
  const contactDetailsAllowed = Boolean(userCanSeeDetails || row.showContactDetails !== false);
  const showName = Boolean(row.showName ?? true) && contactDetailsAllowed;
  const showPhone = Boolean(row.showPhone ?? true) && contactDetailsAllowed;
  const showEmail = Boolean(row.showEmail ?? true);

  const name = showName ? String(row.name || '').trim() : '';
  const phone = showPhone ? String(row.phone || '').trim() : '';
  const email = showEmail ? String(row.email || '').trim() : '';

  return {
    _id: row._id,
    id: row._id,
    enabled: Boolean(row.enabled),
    name,
    phone,
    email,
    showContactDetails: contactDetailsAllowed,
    showName: Boolean(name),
    showPhone: Boolean(phone),
    showEmail: Boolean(email),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// ---------------------------
// Admin: Banners
// ---------------------------
export async function listBanners(req, res, next) {
  try {
    const rows = await MarketingBanner.find({})
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    const payload = rows.map((b) => ({
      ...b,
      imageUrl: b.imageUrl ? toPublicFileUrl(req, b.imageUrl) : '',
    }));
    return success(res, payload, 'Banners fetched');
  } catch (e) {
    return next(e);
  }
}

export async function createBanner(req, res, next) {
  try {
    const rawImageUrl = req.file ? storedBannerFilePath(req.file.filename) : (req.body.imageUrl || '');
    const cleanImageUrl = String(rawImageUrl).trim().replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?/i, '');

    const doc = await MarketingBanner.create({
      message: String(req.body.message || '').trim(),
      imageUrl: cleanImageUrl,
      enabled: Boolean(req.body.enabled),
      sortOrder: req.body.sortOrder ?? 0,
      createdBy: toAdminCreatedBy(req),
    });
    if (!doc.message && !doc.imageUrl) {
      await MarketingBanner.findByIdAndDelete(doc._id);
      return error(res, 'Add a banner image or message', 400);
    }
    const bannerObj = doc.toObject();
    return success(res, {
      ...bannerObj,
      imageUrl: bannerObj.imageUrl ? toPublicFileUrl(req, bannerObj.imageUrl) : '',
    }, 'Banner created', 201);
  } catch (e) {
    return next(e);
  }
}

export async function updateBanner(req, res, next) {
  try {
    const { id } = req.params;
    let imageUrl = req.body.imageUrl != null ? String(req.body.imageUrl).trim() : undefined;
    if (imageUrl != null) {
      imageUrl = imageUrl.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?/i, '');
    }

    const doc = await MarketingBanner.findByIdAndUpdate(
      id,
      {
        ...(req.body.message != null ? { message: req.body.message } : {}),
        ...(imageUrl != null ? { imageUrl } : {}),
        ...(req.body.enabled != null ? { enabled: Boolean(req.body.enabled) } : {}),
        ...(req.body.sortOrder != null ? { sortOrder: req.body.sortOrder } : {}),
      },
      { new: true }
    ).lean();

    if (!doc) return error(res, 'Banner not found', 404);
    return success(res, {
      ...doc,
      imageUrl: doc.imageUrl ? toPublicFileUrl(req, doc.imageUrl) : '',
    }, 'Banner updated');
  } catch (e) {
    return next(e);
  }
}

export async function deleteBanner(req, res, next) {
  try {
    const { id } = req.params;
    const doc = await MarketingBanner.findByIdAndDelete(id).lean();
    if (!doc) return error(res, 'Banner not found', 404);
    return success(res, doc, 'Banner deleted');
  } catch (e) {
    return next(e);
  }
}

// ---------------------------
// Admin: Notices
// ---------------------------
export async function listNotices(req, res, next) {
  try {
    const rows = await MarketingNotice.find({})
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    const payload = rows.map((n) => ({
      ...n,
      imageUrl: n.imageUrl ? toPublicFileUrl(req, n.imageUrl) : '',
    }));
    return success(res, payload, 'Notices fetched');
  } catch (e) {
    return next(e);
  }
}

export async function createNotice(req, res, next) {
  try {
    const rawImageUrl = req.file ? storedNoticeFilePath(req.file.filename) : (req.body.imageUrl || '');
    const cleanImageUrl = String(rawImageUrl).trim().replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?/i, '');

    const doc = await MarketingNotice.create({
      title: req.body.title,
      message: req.body.message,
      imageUrl: cleanImageUrl,
      enabled: Boolean(req.body.enabled),
      sortOrder: req.body.sortOrder ?? 0,
      createdBy: toAdminCreatedBy(req),
    });
    const noticeObj = doc.toObject();
    return success(res, {
      ...noticeObj,
      imageUrl: noticeObj.imageUrl ? toPublicFileUrl(req, noticeObj.imageUrl) : '',
    }, 'Notice created', 201);
  } catch (e) {
    return next(e);
  }
}

export async function updateNotice(req, res, next) {
  try {
    const { id } = req.params;
    let imageUrl = req.body.imageUrl != null ? String(req.body.imageUrl).trim() : undefined;
    if (imageUrl != null) {
      imageUrl = imageUrl.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?/i, '');
    }

    const doc = await MarketingNotice.findByIdAndUpdate(
      id,
      {
        ...(req.body.title != null ? { title: req.body.title } : {}),
        ...(req.body.message != null ? { message: req.body.message } : {}),
        ...(imageUrl != null ? { imageUrl } : {}),
        ...(req.body.enabled != null ? { enabled: Boolean(req.body.enabled) } : {}),
        ...(req.body.sortOrder != null ? { sortOrder: req.body.sortOrder } : {}),
      },
      { new: true }
    ).lean();

    if (!doc) return error(res, 'Notice not found', 404);
    return success(res, {
      ...doc,
      imageUrl: doc.imageUrl ? toPublicFileUrl(req, doc.imageUrl) : '',
    }, 'Notice updated');
  } catch (e) {
    return next(e);
  }
}

export async function deleteNotice(req, res, next) {
  try {
    const { id } = req.params;
    const doc = await MarketingNotice.findByIdAndDelete(id).lean();
    if (!doc) return error(res, 'Notice not found', 404);
    return success(res, doc, 'Notice deleted');
  } catch (e) {
    return next(e);
  }
}

// ---------------------------
// Admin: Support Contacts
// ---------------------------
export async function listSupportContacts(req, res, next) {
  try {
    const rows = await SupportContact.find({})
      .sort({ enabled: -1, createdAt: -1 })
      .lean();
    return success(res, rows, 'Support contacts fetched');
  } catch (e) {
    return next(e);
  }
}

export async function createSupportContact(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const email = String(req.body.email || '').trim();

    if (!name && !phone && !email) {
      return error(res, 'At least one of Name, Phone, or Email must be provided', 400);
    }

    const doc = await SupportContact.create({
      enabled: req.body.enabled == null ? true : Boolean(req.body.enabled),
      name,
      phone,
      email,
      showName: req.body.showName == null ? true : Boolean(req.body.showName),
      showPhone: req.body.showPhone == null ? true : Boolean(req.body.showPhone),
      showEmail: req.body.showEmail == null ? true : Boolean(req.body.showEmail),
      showContactDetails: req.body.showContactDetails == null ? true : Boolean(req.body.showContactDetails),
    });
    return success(res, doc.toObject(), 'Support contact created', 201);
  } catch (e) {
    return next(e);
  }
}

export async function updateSupportContact(req, res, next) {
  try {
    const { id } = req.params;
    const update = {};
    if (req.body.enabled != null) update.enabled = Boolean(req.body.enabled);
    if (req.body.name != null) update.name = String(req.body.name).trim();
    if (req.body.phone != null) update.phone = String(req.body.phone).trim();
    if (req.body.email != null) update.email = String(req.body.email).trim();
    if (req.body.showName != null) update.showName = Boolean(req.body.showName);
    if (req.body.showPhone != null) update.showPhone = Boolean(req.body.showPhone);
    if (req.body.showEmail != null) update.showEmail = Boolean(req.body.showEmail);
    if (req.body.showContactDetails != null) update.showContactDetails = Boolean(req.body.showContactDetails);

    const doc = await SupportContact.findByIdAndUpdate(id, update, { new: true }).lean();

    if (!doc) return error(res, 'Support contact not found', 404);
    return success(res, doc, 'Support contact updated');
  } catch (e) {
    return next(e);
  }
}

export async function deleteSupportContact(req, res, next) {
  try {
    const { id } = req.params;
    const doc = await SupportContact.findByIdAndDelete(id).lean();
    if (!doc) return error(res, 'Support contact not found', 404);
    return success(res, { id }, 'Support contact deleted');
  } catch (e) {
    return next(e);
  }
}

// ---------------------------
// Public: Active data
// ---------------------------
export async function activeBanners(req, res, next) {
  try {
    const rows = await MarketingBanner.find({ enabled: true })
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    const payload = rows.map((b) => ({
      ...b,
      imageUrl: b.imageUrl ? toPublicFileUrl(req, b.imageUrl) : '',
    }));
    return success(res, payload, 'Active banners fetched');
  } catch (e) {
    return next(e);
  }
}

export async function activeNotices(req, res, next) {
  try {
    const rows = await MarketingNotice.find({ enabled: true })
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(10)
      .lean();
    const payload = rows.map((n) => ({
      ...n,
      imageUrl: n.imageUrl ? toPublicFileUrl(req, n.imageUrl) : '',
    }));
    return success(res, payload, 'Active notices fetched');
  } catch (e) {
    return next(e);
  }
}

export async function activeSupportContacts(req, res, next) {
  try {
    const rows = await SupportContact.find({ enabled: true })
      .sort({ createdAt: -1 })
      .lean();
    const userCanSeeDetails = Boolean(req.user?.showSupportContactDetails);
    const payload = rows.map((row) => toPublicSupportContact(row, userCanSeeDetails));
    return success(res, payload, 'Active support contacts fetched');
  } catch (e) {
    return next(e);
  }
}

