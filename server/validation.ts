import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(40)
      .regex(/^[a-zA-Z0-9._-]+$/, 'Username may only contain letters, numbers, dots, underscores, and hyphens.'),
    email: z.string().trim().email('Please enter a valid email address.').max(160),
    phone: z
      .string()
      .trim()
      .min(7, 'Please enter a valid phone number.')
      .max(25)
      .regex(/^[+0-9()\-\s]{7,25}$/, 'Phone number contains invalid characters.'),
    address: z.string().trim().min(3, 'Address or community is required.').max(200),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Username or email is required.').max(160),
  password: z.string().min(1, 'Password is required.').max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(25)
    .regex(/^[+0-9()\-\s]{7,25}$/, 'Phone number contains invalid characters.'),
  address: z.string().trim().min(3, 'Address or community is required.').max(200),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

export const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(140),
  categoryId: z.coerce.number().int().positive('Please select a problem category.'),
  description: z.string().trim().min(15, 'Please provide at least 15 characters describing the problem.').max(3000),
  location: z.string().trim().min(3, 'Location is required.').max(220),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  incidentAt: z.string().trim().optional(),
  isPublic: z.boolean().optional().default(true),
  photoDataUrl: z.string().nullable().optional(),
});

export const adminUpdateComplaintSchema = z.object({
  status: z.enum(['Pending', 'Reviewed', 'Assigned', 'In Progress', 'Resolved', 'Rejected']).optional(),
  assignedStaffId: z.number().int().positive().nullable().optional(),
  adminRemarks: z.string().trim().max(2000).nullable().optional(),
  rejectionReason: z.string().trim().max(1000).nullable().optional(),
  resolutionRemarks: z.string().trim().max(2000).nullable().optional(),
  resolutionPhotoDataUrl: z.string().nullable().optional(),
  assignmentNote: z.string().trim().max(1000).nullable().optional(),
});

export const staffUpdateComplaintSchema = z.object({
  status: z.enum(['Assigned', 'In Progress', 'Resolved']),
  resolutionRemarks: z.string().trim().max(2000).nullable().optional(),
  resolutionPhotoDataUrl: z.string().nullable().optional(),
});

export const createStaffSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username may only contain letters, numbers, dots, underscores, and hyphens.'),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(25)
    .regex(/^[+0-9()\-\s]{7,25}$/, 'Phone number contains invalid characters.'),
  address: z.string().trim().min(3, 'Address or depot location is required.').max(200),
  department: z.string().trim().min(2, 'Department is required.').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export const updateStaffSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(25)
    .regex(/^[+0-9()\-\s]{7,25}$/, 'Phone number contains invalid characters.'),
  address: z.string().trim().min(3, 'Address is required.').max(200),
  department: z.string().trim().min(2, 'Department is required.').max(100),
  isActive: z.boolean().optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  subject: z.string().trim().min(3, 'Subject is required.').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(3000),
});
