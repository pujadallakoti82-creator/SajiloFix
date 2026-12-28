import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './security.ts';

const configuredDbPath = process.env.SQLITE_DB_PATH?.trim();
const defaultDbPath = path.resolve(process.cwd(), 'data', 'sajilofix.db');
const dbFilePath = configuredDbPath ? path.resolve(configuredDbPath) : defaultDbPath;

fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });

export const db = new DatabaseSync(dbFilePath);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
`);

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('citizen', 'staff', 'admin')) DEFAULT 'citizen',
      department TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      icon_name TEXT NOT NULL DEFAULT 'alert-circle'
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_code TEXT NOT NULL UNIQUE,
      reporter_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      assigned_staff_id INTEGER,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High', 'Critical')) DEFAULT 'Medium',
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Reviewed', 'Assigned', 'In Progress', 'Resolved', 'Rejected')) DEFAULT 'Pending',
      is_public INTEGER NOT NULL DEFAULT 1,
      photo_url TEXT,
      resolution_photo_url TEXT,
      admin_remarks TEXT,
      resolution_remarks TEXT,
      rejection_reason TEXT,
      incident_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
      FOREIGN KEY (assigned_staff_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS complaint_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL,
      staff_id INTEGER NOT NULL,
      assigned_by INTEGER NOT NULL,
      note TEXT,
      assigned_at TEXT NOT NULL,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS complaint_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL,
      changed_by INTEGER NOT NULL,
      old_status TEXT,
      new_status TEXT NOT NULL,
      remarks TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      complaint_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
    CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_reporter ON complaints(reporter_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_staff ON complaints(assigned_staff_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
  `);

  seedCategories();
  seedDemoDataIfEmpty();
}

function seedCategories(): void {
  const categories = [
    ['Water Supply', 'water-supply', 'Pipeline leaks, low water pressure, contamination, and public tap repairs.', 'droplets'],
    ['Electricity', 'electricity', 'Power outages, fallen wires, damaged transformers, and faulty meters.', 'zap'],
    ['Roads and Transportation', 'roads-transportation', 'Potholes, cracked asphalt, damaged sidewalks, and traffic sign issues.', 'route'],
    ['Waste Management', 'waste-management', 'Missed garbage collection, overflowing bins, and illegal dumping.', 'trash-2'],
    ['Drainage and Sanitation', 'drainage-sanitation', 'Blocked storm drains, sewage overflow, and clogged culverts.', 'waves'],
    ['Streetlights', 'streetlights', 'Broken lamps, flickering fixtures, and unlit pedestrian walkways.', 'lamp-desk'],
    ['Public Facilities', 'public-facilities', 'Parks, benches, community halls, hostels, and public restrooms.', 'building-2'],
    ['Internet and Communication', 'internet-communication', 'Municipal Wi-Fi outages, dangling cables, and public connectivity.', 'wifi'],
    ['Other', 'other', 'General civic maintenance requests not covered above.', 'help-circle'],
  ];

  const insert = db.prepare(`
    INSERT OR IGNORE INTO categories (name, slug, description, icon_name)
    VALUES (?, ?, ?, ?)
  `);
  for (const [name, slug, description, iconName] of categories) {
    insert.run(name, slug, description, iconName);
  }
}

function daysAgoIso(daysAgo: number, hourOffset = 10): string {
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  d.setUTCHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function seedDemoDataIfEmpty(): void {
  // If DEMO_ADMIN_PASSWORD is set in environment secrets, keep the admin account synced to it
  const configuredAdminPw = process.env.DEMO_ADMIN_PASSWORD?.trim();
  const existingAdmin = db.prepare(`SELECT id FROM users WHERE username = 'admin'`).get() as
    | { id: number }
    | undefined;
  if (existingAdmin && configuredAdminPw) {
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      hashPassword(configuredAdminPw),
      new Date().toISOString(),
      existingAdmin.id,
    );
  }

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  // Initial local/preview accounts (override via environment variables in Settings -> Secrets or .env)
  const adminPassword = configuredAdminPw || 'Admin@1234';
  const staffPassword = process.env.DEMO_STAFF_PASSWORD?.trim() || 'Staff@1234';
  const citizenPassword = process.env.DEMO_CITIZEN_PASSWORD?.trim() || 'Citizen@1234';

  const insertUser = db.prepare(`
    INSERT INTO users (full_name, username, email, phone, address, role, department, is_active, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);

  const adminRes = insertUser.run(
    'Aarav Shrestha',
    'admin',
    'admin@sajilofix.org',
    '+977-9841001001',
    'Lalitpur Metropolitan Office, Pulchowk',
    'admin',
    'Civic Operations',
    hashPassword(adminPassword),
    daysAgoIso(180),
    daysAgoIso(1),
  );
  const adminId = Number(adminRes.lastInsertRowid);

  const staff1Res = insertUser.run(
    'Bikash Gurung',
    'bikash_staff',
    'bikash.staff@sajilofix.org',
    '+977-9841002001',
    'Ward 3 Maintenance Depot, Jawalakhel',
    'staff',
    'Water & Drainage',
    hashPassword(staffPassword),
    daysAgoIso(165),
    daysAgoIso(2),
  );
  const staff1Id = Number(staff1Res.lastInsertRowid);

  const staff2Res = insertUser.run(
    'Sita Rai',
    'sita_staff',
    'sita.staff@sajilofix.org',
    '+977-9841002002',
    'Municipal Works Yard, Kupondole',
    'staff',
    'Roads & Sanitation',
    hashPassword(staffPassword),
    daysAgoIso(150),
    daysAgoIso(3),
  );
  const staff2Id = Number(staff2Res.lastInsertRowid);

  const staff3Res = insertUser.run(
    'Ramesh Tamang',
    'ramesh_staff',
    'ramesh.staff@sajilofix.org',
    '+977-9841002003',
    'Electrical Substation, Patan',
    'staff',
    'Electrical & Streetlights',
    hashPassword(staffPassword),
    daysAgoIso(140),
    daysAgoIso(2),
  );
  const staff3Id = Number(staff3Res.lastInsertRowid);

  const citizen1Res = insertUser.run(
    'Puja Dallakoti',
    'puja',
    'puja@example.com',
    '+977-9841234567',
    'Ward 4, Jhamsikhel, Lalitpur',
    'citizen',
    null,
    hashPassword(citizenPassword),
    daysAgoIso(120),
    daysAgoIso(4),
  );
  const citizen1Id = Number(citizen1Res.lastInsertRowid);

  const citizen2Res = insertUser.run(
    'Nabin Poudel',
    'nabin',
    'nabin@example.com',
    '+977-9851223344',
    'Ward 10, Chakupat, Lalitpur',
    'citizen',
    null,
    hashPassword(citizenPassword),
    daysAgoIso(110),
    daysAgoIso(5),
  );
  const citizen2Id = Number(citizen2Res.lastInsertRowid);

  const citizen3Res = insertUser.run(
    'Anisha Magar',
    'anisha',
    'anisha@example.com',
    '+977-9803344556',
    'Campus Hostel Block B, Pulchowk',
    'citizen',
    null,
    hashPassword(citizenPassword),
    daysAgoIso(95),
    daysAgoIso(6),
  );
  const citizen3Id = Number(citizen3Res.lastInsertRowid);

  const citizen4Res = insertUser.run(
    'Dipak Adhikari',
    'dipak',
    'dipak@example.com',
    '+977-9811445566',
    'Ward 2, Sanepa Heights',
    'citizen',
    null,
    hashPassword(citizenPassword),
    daysAgoIso(75),
    daysAgoIso(3),
  );
  const citizen4Id = Number(citizen4Res.lastInsertRowid);

  const catMap = new Map<string, number>();
  const cats = db.prepare('SELECT id, slug FROM categories').all() as Array<{ id: number; slug: string }>;
  for (const c of cats) catMap.set(c.slug, c.id);

  const insertComplaint = db.prepare(`
    INSERT INTO complaints (
      complaint_code, reporter_id, category_id, assigned_staff_id,
      title, description, location, latitude, longitude,
      priority, status, is_public, photo_url, resolution_photo_url,
      admin_remarks, resolution_remarks, rejection_reason,
      incident_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertHistory = db.prepare(`
    INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, remarks, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertAssignment = db.prepare(`
    INSERT INTO complaint_assignments (complaint_id, staff_id, assigned_by, note, assigned_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertNotification = db.prepare(`
    INSERT INTO notifications (user_id, complaint_id, title, message, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const seedItems = [
    {
      code: 'SF-2026-0001',
      reporter: citizen1Id,
      cat: 'water-supply',
      staff: staff1Id,
      title: 'Burst roadside water valve leaking continuously',
      desc: 'The main municipal distribution valve near the stone curb has been leaking heavily since early morning, flooding the lane edge and reducing pressure for 14 nearby homes.',
      location: 'Ward 4, Jhamsikhel Main Road',
      lat: 27.6778,
      lng: 85.3086,
      priority: 'High',
      status: 'In Progress',
      isPublic: 1,
      photo: '/src/assets/images/issue_water_supply_1798444424871.jpg',
      resPhoto: null,
      adminRemarks: 'Verified with local ward engineer. Dispatched Water & Drainage crew for gasket replacement.',
      resRemarks: 'Shutoff scheduled; replacement brass valve seat is being installed.',
      rejReason: null,
      createdDaysAgo: 3,
      updatedDaysAgo: 1,
    },
    {
      code: 'SF-2026-0002',
      reporter: citizen2Id,
      cat: 'roads-transportation',
      staff: staff2Id,
      title: 'Deep asphalt pothole obstructing two-wheeler lane',
      desc: 'A wide pothole approximately 1.2 meters across has developed right along the eastbound curb near the pedestrian crossing, causing sudden braking during peak hours.',
      location: 'Ward 10, Chakupat School Marg',
      lat: 27.6844,
      lng: 85.3249,
      priority: 'High',
      status: 'Assigned',
      isPublic: 1,
      photo: '/src/assets/images/issue_road_pothole_1798444425181.jpg',
      resPhoto: null,
      adminRemarks: 'Prioritized for cold-mix patch repair before weekend rain forecast.',
      resRemarks: null,
      rejReason: null,
      createdDaysAgo: 5,
      updatedDaysAgo: 2,
    },
    {
      code: 'SF-2026-0003',
      reporter: citizen3Id,
      cat: 'streetlights',
      staff: staff3Id,
      title: 'Flickering streetlight pole along hostel walkway',
      desc: 'Lamp pole #14 along the north walkway outside Hostel Block B shuts off intermittently after 7 PM, leaving the footpath dark for evening students.',
      location: 'Pulchowk Campus North Walkway',
      lat: 27.6815,
      lng: 85.3189,
      priority: 'Medium',
      status: 'Resolved',
      isPublic: 1,
      photo: '/src/assets/images/issue_streetlight_1798444424911.jpg',
      resPhoto: '/src/assets/images/issue_streetlight_1798444424911.jpg',
      adminRemarks: 'Assigned to campus electrical maintenance unit.',
      resRemarks: 'Replaced faulty LED driver and photocell sensor. Tested continuously overnight across 3 cycles.',
      rejReason: null,
      createdDaysAgo: 18,
      updatedDaysAgo: 12,
    },
    {
      code: 'SF-2026-0004',
      reporter: citizen4Id,
      cat: 'waste-management',
      staff: staff2Id,
      title: 'Corner recycling point cleanup and covered bin replacement',
      desc: 'Open waste piles and cracked bins at the Sanepa corner junction caused unpleasant odor and scattered debris during windy afternoons.',
      location: 'Ward 2, Sanepa Corner Junction',
      lat: 27.6858,
      lng: 85.3029,
      priority: 'Medium',
      status: 'Resolved',
      isPublic: 1,
      photo: '/src/assets/images/issue_waste_resolved_1798444424991.jpg',
      resPhoto: '/src/assets/images/issue_waste_resolved_1798444424991.jpg',
      adminRemarks: 'Approved replacement with four covered segregated bins.',
      resRemarks: 'Area fully swept, disinfected, and equipped with four covered municipal recycling bins on a paved pad.',
      rejReason: null,
      createdDaysAgo: 26,
      updatedDaysAgo: 20,
    },
    {
      code: 'SF-2026-0005',
      reporter: citizen1Id,
      cat: 'drainage-sanitation',
      staff: staff1Id,
      title: 'Clogged roadside storm drain backing up near bus stop',
      desc: 'Plastic wrappers and silt have completely blocked the grating at the south corner bus stop, causing standing water across the curb.',
      location: 'Ward 3, Jawalakhel Chowk South',
      lat: 27.6736,
      lng: 85.3136,
      priority: 'Critical',
      status: 'Reviewed',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Inspection confirmed silt blockage. Scheduling suction clearing truck for next shift.',
      resRemarks: null,
      rejReason: null,
      createdDaysAgo: 2,
      updatedDaysAgo: 1,
    },
    {
      code: 'SF-2026-0006',
      reporter: citizen3Id,
      cat: 'internet-communication',
      staff: null,
      title: 'Community library public Wi-Fi router unresponsive',
      desc: 'The ground-floor reading room access point has dropped all connections since Tuesday afternoon; students cannot access digital catalog terminals.',
      location: 'Patan Community Library, Mangalbazar',
      lat: 27.6727,
      lng: 85.3253,
      priority: 'Medium',
      status: 'Pending',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: null,
      resRemarks: null,
      rejReason: null,
      createdDaysAgo: 1,
      updatedDaysAgo: 1,
    },
    {
      code: 'SF-2026-0007',
      reporter: citizen2Id,
      cat: 'electricity',
      staff: staff3Id,
      title: 'Loose overhead service drop wire near shop awning',
      desc: 'Following gusty winds, a low-hanging electrical drop line dips within two meters of the sidewalk awning.',
      location: 'Ward 5, Kumaripati Arcade',
      lat: 27.6699,
      lng: 85.3208,
      priority: 'Critical',
      status: 'In Progress',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Emergency electrical safety ticket opened immediately.',
      resRemarks: 'Hazard cones deployed; line crew re-tensioning bracket clamp.',
      rejReason: null,
      createdDaysAgo: 4,
      updatedDaysAgo: 1,
    },
    {
      code: 'SF-2026-0008',
      reporter: citizen4Id,
      cat: 'public-facilities',
      staff: staff2Id,
      title: 'Broken wooden slats on two park seating benches',
      desc: 'Two benches on the eastern side of the pocket park have cracked planks with exposed bolt heads.',
      location: 'Ward 1, Kupondole Riverside Park',
      lat: 27.6881,
      lng: 85.3176,
      priority: 'Low',
      status: 'Resolved',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Scheduled under monthly park carpentry maintenance.',
      resRemarks: 'Installed weather-treated hardwood slats and recessed stainless bolts.',
      rejReason: null,
      createdDaysAgo: 42,
      updatedDaysAgo: 35,
    },
    {
      code: 'SF-2026-0009',
      reporter: citizen1Id,
      cat: 'roads-transportation',
      staff: staff2Id,
      title: 'Faded pedestrian zebra crossing near clinic entrance',
      desc: 'High traffic along the clinic entrance makes crossing difficult for elderly visitors due to worn paint markings.',
      location: 'Ward 4, Dhobighat Ring Road Exit',
      lat: 27.6749,
      lng: 85.3011,
      priority: 'Medium',
      status: 'Resolved',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Included in Ward 4 road marking sprint.',
      resRemarks: 'Repainted reflective thermoplastic crosswalk stripes.',
      rejReason: null,
      createdDaysAgo: 62,
      updatedDaysAgo: 55,
    },
    {
      code: 'SF-2026-0010',
      reporter: citizen2Id,
      cat: 'water-supply',
      staff: staff1Id,
      title: 'Irregular evening water pressure in lower lane',
      desc: 'Evening supply drops completely after 5 PM along the dead-end spur serving six households.',
      location: 'Ward 11, Kumbheshwor Lane',
      lat: 27.6789,
      lng: 85.3266,
      priority: 'Medium',
      status: 'Resolved',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Assigned pressure audit to Water & Drainage.',
      resRemarks: 'Cleared air lock and adjusted branch gate valve balancing.',
      rejReason: null,
      createdDaysAgo: 88,
      updatedDaysAgo: 78,
    },
    {
      code: 'SF-2026-0011',
      reporter: citizen3Id,
      cat: 'waste-management',
      staff: staff2Id,
      title: 'Overflowing compost bin behind hostel canteen',
      desc: 'Weekend organic waste was not collected on schedule, attracting stray animals.',
      location: 'Pulchowk Hostel Block A Rear Gate',
      lat: 27.6808,
      lng: 85.3171,
      priority: 'High',
      status: 'Resolved',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Added extra Sunday pickup slot.',
      resRemarks: 'Cleared overflow and updated recurring collection schedule.',
      rejReason: null,
      createdDaysAgo: 112,
      updatedDaysAgo: 108,
    },
    {
      code: 'SF-2026-0012',
      reporter: citizen4Id,
      cat: 'other',
      staff: null,
      title: 'Request to relocate private commercial billboard',
      desc: 'Advertising hoarding mounted inside private commercial compound wall.',
      location: 'Ward 2, Private Commercial Complex',
      lat: 27.6869,
      lng: 85.3075,
      priority: 'Low',
      status: 'Rejected',
      isPublic: 0,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Outside municipal public right-of-way jurisdiction.',
      resRemarks: null,
      rejReason: 'This structure stands inside private property and falls under building owner management rather than municipal maintenance.',
      createdDaysAgo: 48,
      updatedDaysAgo: 46,
    },
    {
      code: 'SF-2026-0013',
      reporter: citizen1Id,
      cat: 'streetlights',
      staff: staff3Id,
      title: 'Three dark lamp posts near corner temple steps',
      desc: 'Series circuit appears tripped causing three consecutive poles to remain dark after sunset.',
      location: 'Ward 4, Baglamukhi Approach Road',
      lat: 27.6762,
      lng: 85.3242,
      priority: 'High',
      status: 'Resolved',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: 'Assigned to electrical team for relay test.',
      resRemarks: 'Replaced corroded junction box breaker; all three lights operational.',
      rejReason: null,
      createdDaysAgo: 138,
      updatedDaysAgo: 132,
    },
    {
      code: 'SF-2026-0014',
      reporter: citizen2Id,
      cat: 'drainage-sanitation',
      staff: null,
      title: 'Open manhole cover missing safety grate',
      desc: 'The cast-iron grate over the sidewalk inspection chamber is cracked and missing a corner segment.',
      location: 'Ward 9, Balkumari Link Road',
      lat: 27.6711,
      lng: 85.3358,
      priority: 'Critical',
      status: 'Pending',
      isPublic: 1,
      photo: null,
      resPhoto: null,
      adminRemarks: null,
      resRemarks: null,
      rejReason: null,
      createdDaysAgo: 0,
      updatedDaysAgo: 0,
    },
  ];

  for (const item of seedItems) {
    const createdAt = daysAgoIso(item.createdDaysAgo, 9);
    const updatedAt = daysAgoIso(item.updatedDaysAgo, 15);
    const categoryId = catMap.get(item.cat) ?? 1;

    const res = insertComplaint.run(
      item.code,
      item.reporter,
      categoryId,
      item.staff,
      item.title,
      item.desc,
      item.location,
      item.lat,
      item.lng,
      item.priority,
      item.status,
      item.isPublic,
      item.photo,
      item.resPhoto,
      item.adminRemarks,
      item.resRemarks,
      item.rejReason,
      createdAt,
      createdAt,
      updatedAt,
    );
    const complaintId = Number(res.lastInsertRowid);

    // Build accurate lifecycle status history
    insertHistory.run(complaintId, item.reporter, null, 'Pending', 'Complaint submitted by resident.', createdAt);

    if (item.status !== 'Pending') {
      insertHistory.run(
        complaintId,
        adminId,
        'Pending',
        item.status === 'Rejected' ? 'Rejected' : 'Reviewed',
        item.status === 'Rejected' ? item.rejReason : (item.adminRemarks || 'Reviewed by administrator.'),
        daysAgoIso(Math.max(item.updatedDaysAgo, Math.floor((item.createdDaysAgo + item.updatedDaysAgo) / 2)), 11),
      );
    }

    if (item.staff && ['Assigned', 'In Progress', 'Resolved'].includes(item.status)) {
      insertAssignment.run(
        complaintId,
        item.staff,
        adminId,
        'Please inspect the site and update progress notes.',
        daysAgoIso(Math.max(item.updatedDaysAgo, item.createdDaysAgo - 1), 12),
      );
      insertHistory.run(
        complaintId,
        adminId,
        'Reviewed',
        'Assigned',
        'Assigned to responsible maintenance specialist.',
        daysAgoIso(Math.max(item.updatedDaysAgo, item.createdDaysAgo - 1), 12),
      );
    }

    if (item.staff && ['In Progress', 'Resolved'].includes(item.status)) {
      insertHistory.run(
        complaintId,
        item.staff,
        'Assigned',
        'In Progress',
        'Field crew arrived and initiated repair work.',
        daysAgoIso(Math.max(item.updatedDaysAgo, item.updatedDaysAgo + 1), 14),
      );
    }

    if (item.staff && item.status === 'Resolved') {
      insertHistory.run(
        complaintId,
        item.staff,
        'In Progress',
        'Resolved',
        item.resRemarks || 'Issue resolved and verified.',
        updatedAt,
      );
    }

    // Notifications for key residents
    if (item.reporter === citizen1Id) {
      insertNotification.run(
        citizen1Id,
        complaintId,
        `Report ${item.code} is ${item.status}`,
        `Update for "${item.title}": Current status is ${item.status}.`,
        item.status === 'Resolved' ? 1 : 0,
        updatedAt,
      );
    }
    if (item.staff && ['Assigned', 'In Progress'].includes(item.status)) {
      insertNotification.run(
        item.staff,
        complaintId,
        `Assigned Task ${item.code}`,
        `You are assigned to "${item.title}" at ${item.location}.`,
        0,
        updatedAt,
      );
    }
  }

  // Admin notification for new pending complaint
  insertNotification.run(
    adminId,
    14,
    'New Critical Complaint SF-2026-0014',
    'Open manhole cover missing safety grate reported at Ward 9, Balkumari Link Road.',
    0,
    daysAgoIso(0, 10),
  );

  // Sample contact messages
  const insertContact = db.prepare(`
    INSERT INTO contact_messages (name, email, subject, message, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertContact.run(
    'Prakash Joshi',
    'prakash.joshi@ward4.org',
    'Neighborhood onboarding request',
    'We would like to onboard our Ward 4 resident committee onto SajiloFix for quarterly streetlight and drainage tracking.',
    0,
    daysAgoIso(2, 11),
  );
  insertContact.run(
    'Maya Shrestha',
    'maya@campusadmin.edu',
    'Hostel maintenance workflow setup',
    'Could we create separate staff accounts for our plumbing and electrical hostel teams?',
    0,
    daysAgoIso(5, 16),
  );
  insertContact.run(
    'Kiran Thapa',
    'kiran.thapa@example.com',
    'Thank you for resolving Sanepa waste issue',
    'The new covered bins near Sanepa Corner look great and have kept the sidewalk clean all week.',
    1,
    daysAgoIso(14, 9),
  );
}

export function generateNextComplaintCode(): string {
  const year = new Date().getFullYear();
  const row = db
    .prepare('SELECT id FROM complaints ORDER BY id DESC LIMIT 1')
    .get() as { id: number } | undefined;
  const nextNum = (row?.id ?? 0) + 1;
  return `SF-${year}-${String(nextNum).padStart(4, '0')}`;
}
