import { body, param } from 'express-validator';

const STR_MAX = 500;

// ---------------------------
// Banners
// ---------------------------
export const bannerCreateValidators = [
  body('message').optional({ values: 'falsy' }).trim().isLength({ max: STR_MAX }),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 }),
  body('enabled').optional({ values: 'falsy' }).isBoolean().toBoolean(),
  body('sortOrder').optional({ values: 'falsy' }).isInt().toInt(),
];

export const bannerUpdateValidators = [
  param('id').isMongoId(),
  body('message').optional({ values: 'falsy' }).trim().isLength({ max: STR_MAX }),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 }),
  body('enabled').optional({ values: 'falsy' }).isBoolean().toBoolean(),
  body('sortOrder').optional({ values: 'falsy' }).isInt().toInt(),
];

export const bannerDeleteValidators = [param('id').isMongoId()];

// ---------------------------
// Notices
// ---------------------------
export const noticeCreateValidators = [
  body('title').trim().notEmpty().isLength({ max: 120 }),
  body('message').trim().notEmpty().isLength({ max: STR_MAX }),
  body('imageUrl').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  body('enabled').optional({ values: 'falsy' }).isBoolean().toBoolean(),
  body('sortOrder').optional({ values: 'falsy' }).isInt().toInt(),
];

export const noticeUpdateValidators = [
  param('id').isMongoId(),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  body('message').optional({ values: 'falsy' }).trim().isLength({ max: STR_MAX }),
  body('imageUrl').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  body('enabled').optional({ values: 'falsy' }).isBoolean().toBoolean(),
  body('sortOrder').optional({ values: 'falsy' }).isInt().toInt(),
];

export const noticeDeleteValidators = [param('id').isMongoId()];

// ---------------------------
// Support Contacts
// ---------------------------
export const supportDeleteValidators = [param('id').isMongoId()];

export const supportCreateValidators = [
  body('enabled').optional().isBoolean().toBoolean(),
  body('name').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .isLength({ max: 120 }),
  body('showName').optional().isBoolean().toBoolean(),
  body('showPhone').optional().isBoolean().toBoolean(),
  body('showEmail').optional().isBoolean().toBoolean(),
  body('showContactDetails').optional().isBoolean().toBoolean(),
  body().custom((_, { req }) => {
    const hasName = Boolean(String(req.body.name || '').trim());
    const hasPhone = Boolean(String(req.body.phone || '').trim());
    const hasEmail = Boolean(String(req.body.email || '').trim());
    if (!hasName && !hasPhone && !hasEmail) {
      throw new Error('At least one of Name, Phone, or Email must be provided');
    }
    return true;
  }),
];

export const supportUpdateValidators = [
  param('id').isMongoId(),
  body('enabled').optional().isBoolean().toBoolean(),
  body('name').optional().trim().isLength({ max: 120 }),
  body('phone').optional().trim().isLength({ max: 40 }),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .isLength({ max: 120 }),
  body('showName').optional().isBoolean().toBoolean(),
  body('showPhone').optional().isBoolean().toBoolean(),
  body('showEmail').optional().isBoolean().toBoolean(),
  body('showContactDetails').optional().isBoolean().toBoolean(),
];

