import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ComplaintPriority, ComplaintStatus } from '../types';

export type Language = 'en' | 'ne';

const STORAGE_KEY = 'sajilofix_lang';

const TRANSLATIONS = {
  en: {
    // Brand & Navigation
    navHome: 'Home',
    navIssues: 'Public Issues',
    navHow: 'How It Works',
    navAbout: 'About',
    navContact: 'Contact',
    navSignIn: 'Sign In',
    navDashboard: 'Open Dashboard',
    navSignOut: 'Sign Out',
    navReport: 'Report a Problem',
    navCreateAccount: 'Create Account',
    langSwitchLabel: 'Language',

    // Footer
    footerDesc:
      'A transparent community problem reporting and management platform helping neighborhoods, campuses, hostels, and local bodies resolve everyday infrastructure issues together.',
    footerPlatform: 'Platform',
    footerAccess: 'Access',
    footerCreateCitizen: 'Create Citizen Account',
    footerCopyright: 'SajiloFix. Community Problem Reporting System.',
    footerDemoNote: 'Demo environment uses sample civic records.',

    // Home
    heroKicker: 'Community Problem Reporting Platform',
    heroTitle: 'Report local problems and track every repair to completion.',
    heroSubtitle:
      'SajiloFix connects residents, campuses, and local organizations directly with maintenance teams. Submit issues in minutes, follow transparent status timelines, and see resolved improvements across your neighborhood.',
    heroCtaPrimary: 'Report a Problem',
    heroCtaSecondary: 'Browse Public Issues',
    heroFoot: 'Serving wards, colleges, hostels, and residential communities · Free citizen reporting',
    statTotal: 'Public reports logged',
    statResolved: 'Verified resolutions',
    statRate: 'Overall resolution rate',
    statAvg: 'Average time to resolve',
    howTitle: 'How SajiloFix resolves issues',
    howSubtitle:
      'Every submitted complaint receives a unique tracking ID and follows a documented, auditable workflow from intake through field verification.',
    howLink: 'See full workflow',
    step1Title: 'Submit a report',
    step1Text:
      'Describe the problem, select a category, pin the exact street location on the map, and attach an optional photo.',
    step2Title: 'Administrative review',
    step2Text:
      'Operations coordinators inspect the ticket, verify jurisdiction, set priority, and post clear review remarks.',
    step3Title: 'Staff assignment',
    step3Text:
      'The issue is dispatched to the responsible water, road, electrical, or sanitation crew with live work tracking.',
    step4Title: 'Verified resolution',
    step4Text:
      'Once repairs are complete, staff upload resolution notes and proof photos, and residents receive an instant notification.',
    catTitle: 'Problem categories',
    catSubtitle: 'Select any category below to view reported issues and resolution counts in your area.',
    reportsSuffix: 'reports',
    recentTitle: 'Recently reported public issues',
    recentSubtitle: 'Live public records from the SajiloFix database. Reporter contact details remain private.',
    viewAllIssues: 'View all public issues',
    reportedPrefix: 'Reported',
    impactTitle: 'Built for transparent accountability across local communities',
    impactSubtitle:
      'From neighborhood water leaks and broken streetlights to campus hostel maintenance, every status change is timestamped and communicated directly to the resident who raised the issue.',

    // Contact Us
    contactKicker: 'Contact Us',
    contactTitle: 'Get in touch with SajiloFix',
    contactSubtitle:
      'Questions about onboarding your ward, college, or maintenance team? Send us a message and our operations team will follow up directly.',
    contactEmail: 'Email',
    contactPhone: 'Phone',
    contactFormName: 'Full name',
    contactFormNamePh: 'Your full name',
    contactFormEmail: 'Email address',
    contactFormEmailPh: 'you@example.com',
    contactFormSubject: 'Subject',
    contactFormSubjectPh: 'How can we help?',
    contactFormMessage: 'Message',
    contactFormMessagePh: 'Write your inquiry or feedback...',
    contactSend: 'Send Message',
    contactSending: 'Sending message...',

    // About
    aboutKicker: 'About SajiloFix',
    aboutTitle: 'Transparent civic maintenance for everyday communities.',
    aboutSubtitle:
      'SajiloFix replaces scattered phone calls, paper logbooks, and unreturned messages with a single structured workflow where residents can report local issues and track verified repairs from intake to completion.',
    aboutMissionTitle: 'Our Mission',
    aboutMissionBody:
      'Give every resident, student, and community member an accessible way to document public infrastructure problems with evidence, while giving operations teams clear visibility to prioritize urgent safety hazards first.',
    aboutVisionTitle: 'Our Vision',
    aboutVisionBody:
      'Build accountable local neighborhoods, campuses, and municipalities where maintenance history is measurable, turnaround times steadily improve, and communities trust the process because they can see every update.',
    aboutWhoTitle: 'Who SajiloFix serves',
    aboutWho1Title: 'Local neighborhoods & wards',
    aboutWho1Body: 'Track water supply leaks, potholes, waste pickup, blocked drainage, and streetlights.',
    aboutWho2Title: 'Colleges & campuses',
    aboutWho2Body: 'Manage classroom electrical faults, Wi-Fi outages, and walkway lighting repairs.',
    aboutWho3Title: 'Hostels & residential blocks',
    aboutWho3Body: 'Coordinate plumbers, electricians, and sanitation staff with timestamped proof.',
    contactOurTeam: 'Contact Our Team',

    // How It Works page
    hiwKicker: 'Reporting Lifecycle',
    hiwTitle: 'How SajiloFix tracks a problem from submission to resolution',
    hiwSubtitle:
      'Every complaint keeps a complete, immutable status history log so citizens, staff, and administrators always know what happened and who is handling the next step.',
    hiwCtaTitle: 'Have an issue to report today?',
    hiwCtaSubtitle: 'Submit your complaint in under two minutes and follow every update live.',

    // Public Issues page
    issuesTitle: 'Public Complaints',
    issuesSubtitle:
      'Browse community-reported issues and track resolution progress. Private contact data is never shown.',
    searchLabel: 'Search by ID, title, or keyword',
    searchPh: 'e.g. SF-2026-0001 or pothole',
    categoryLabel: 'Category',
    allCategories: 'All categories',
    statusLabel: 'Status',
    allStatuses: 'All statuses',
    locationLabel: 'Location',
    locationPh: 'Ward or street',
    matchingSuffix: 'matching complaints',
    clearFilters: 'Clear filters',
    noIssuesFound: 'No public complaints found',
    noIssuesHint: 'Try adjusting your search keywords, category, status, or location filters.',
    resetFilters: 'Reset filters',
    prevPage: 'Previous',
    nextPage: 'Next',

    // Auth
    loginTitle: 'Sign in to SajiloFix',
    loginSubtitle: 'Use your username or email address to access your role dashboard.',
    loginIdentifier: 'Username or email',
    loginPassword: 'Password',
    loginRemember: 'Keep me signed in for 30 days',
    loginBtn: 'Sign In',
    loginBusy: 'Signing in...',
    loginNewPrompt: 'New to SajiloFix?',
    loginCreateLink: 'Create a citizen account',
    demoTitle: 'Demo Environment Accounts',
    demoSubtitle:
      'Select any sample account below to test Citizen, Maintenance Staff, or Administrator workflows immediately.',
    useCredentials: 'Use credentials',
    regTitle: 'Create a citizen account',
    regSubtitle: 'Register to report community problems, attach photos, and receive status notifications.',
    regUsername: 'Username',
    regPhone: 'Phone number',
    regAddress: 'Address or community',
    regConfirmPassword: 'Confirm password',
    regBtn: 'Create Account',
    regBusy: 'Creating account...',
    regHavePrompt: 'Already have an account?',

    // Dashboard sidebar & common
    dashOverview: 'Overview',
    dashComplaints: 'Complaints',
    dashUsersStaff: 'Users & Staff',
    dashMessages: 'Messages',
    dashNotifications: 'Notifications',
    dashProfile: 'Profile',
    dashPublicSite: 'Public Site',
    dashAssignedTasks: 'Assigned Tasks',
    dashMyDashboard: 'My Dashboard',
    dashReportProblem: 'Report Problem',
    dashNewReport: 'New Report',
    welcomeBack: 'Welcome back',
    citizenSubtitle: 'Track the status of every community problem you have reported.',
    reportNewBtn: 'Report New Problem',
    statMyTotal: 'Total Reports',
    statMyPending: 'Pending Reports',
    statMyProgress: 'In Progress',
    statMyResolved: 'Resolved Reports',
    myComplaintsTitle: 'My Complaints',
    recentUpdatesTitle: 'Recent Updates',
    viewAll: 'View all',
    trackAction: 'Track',
    updateTaskAction: 'Update Task',
    manageAction: 'Manage',

    // Report Problem
    rpTitle: 'Report a Problem',
    rpSubtitle: 'Provide clear details so our team can review and dispatch maintenance staff quickly.',
    rpFieldTitle: 'Problem title',
    rpFieldCat: 'Category',
    rpSelectCat: 'Select category',
    rpFieldPriority: 'Priority level',
    rpFieldDesc: 'Detailed description',
    rpFieldLoc: 'Location',
    rpFieldDate: 'Date and time observed',
    rpFieldMap: 'Optional map location (click to pin exact spot)',
    rpClearPin: 'Clear pin',
    rpFieldPhoto: 'Problem photograph (optional — JPG, PNG, or WEBP, max 4 MB)',
    rpUploadPrompt: 'Click to upload a photograph',
    rpPublicCheck:
      'Allow this complaint to appear on the Public Issues page (your email and phone number are always kept private).',
    rpCancel: 'Cancel',
    rpSubmit: 'Submit Complaint',
    rpSubmitting: 'Submitting report...',

    // Statuses & Priorities
    statusPending: 'Pending',
    statusReviewed: 'Reviewed',
    statusAssigned: 'Assigned',
    statusInProgress: 'In Progress',
    statusResolved: 'Resolved',
    statusRejected: 'Rejected',
    prioLow: 'Low',
    prioMedium: 'Medium',
    prioHigh: 'High',
    prioCritical: 'Critical',
  },
  ne: {
    // Brand & Navigation
    navHome: 'गृहपृष्ठ',
    navIssues: 'सार्वजनिक समस्याहरू',
    navHow: 'कसरी काम गर्छ',
    navAbout: 'हाम्रो बारेमा',
    navContact: 'सम्पर्क',
    navSignIn: 'लग-इन',
    navDashboard: 'ड्यासबोर्ड खोल्नुहोस्',
    navSignOut: 'लग-आउट',
    navReport: 'समस्या दर्ता गर्नुहोस्',
    navCreateAccount: 'खाता खोल्नुहोस्',
    langSwitchLabel: 'भाषा',

    // Footer
    footerDesc:
      'टोल, क्याम्पस, होस्टेल तथा स्थानीय निकायहरूमा देखिने दैनिक पूर्वाधार समस्याहरूलाई पारदर्शी रूपमा दर्ता, अनुगमन र समाधान गर्न सहयोग गर्ने साझा मञ्च।',
    footerPlatform: 'मञ्च',
    footerAccess: 'पहुँच',
    footerCreateCitizen: 'नागरिक खाता खोल्नुहोस्',
    footerCopyright: 'SajiloFix. सामुदायिक समस्या दर्ता तथा व्यवस्थापन प्रणाली।',
    footerDemoNote: 'डेमो वातावरणमा नमुना विवरणहरू प्रयोग गरिएका छन्।',

    // Home
    heroKicker: 'सामुदायिक समस्या दर्ता मञ्च',
    heroTitle: 'स्थानीय समस्या दर्ता गर्नुहोस् र समाधानसम्म हरेक प्रगति हेर्नुहोस्।',
    heroSubtitle:
      'SajiloFix ले नागरिक, क्याम्पस र स्थानीय समुदायलाई मर्मत टोलीसँग सिधै जोड्छ। केही मिनेटमै समस्या दर्ता गर्नुहोस्, पारदर्शी प्रगति विवरण हेर्नुहोस् र समाधान भएका कामहरू अनुगमन गर्नुहोस्।',
    heroCtaPrimary: 'समस्या दर्ता गर्नुहोस्',
    heroCtaSecondary: 'सार्वजनिक समस्याहरू हेर्नुहोस्',
    heroFoot: 'वडा, कलेज, होस्टेल तथा आवासीय समुदायहरूका लागि · निःशुल्क नागरिक सेवा',
    statTotal: 'दर्ता भएका सार्वजनिक रिपोर्ट',
    statResolved: 'प्रमाणित समाधानहरू',
    statRate: 'समग्र समाधान दर',
    statAvg: 'समाधानमा लाग्ने औसत समय',
    howTitle: 'SajiloFix ले समस्या कसरी समाधान गर्छ',
    howSubtitle:
      'हरेक दर्ता गरिएको गुनासोले छुट्टै ट्र्याकिङ आईडी पाउँछ र दर्तादेखि समाधान प्रमाणीकरणसम्म पारदर्शी प्रक्रियामा अघि बढ्छ।',
    howLink: 'पूर्ण प्रक्रिया हेर्नुहोस्',
    step1Title: 'समस्या दर्ता गर्नुहोस्',
    step1Text:
      'समस्याको विवरण लेख्नुहोस्, श्रेणी छान्नुहोस्, नक्सामा स्थान चिन्ह लगाउनुहोस् र आवश्यक परे फोटो संलग्न गर्नुहोस्।',
    step2Title: 'प्रशासनिक समीक्षा',
    step2Text:
      'व्यवस्थापक टोलीले गुनासो जाँच गरी प्राथमिकता निर्धारण गर्छ र स्पष्ट समीक्षा टिप्पणी राख्छ।',
    step3Title: 'कर्मचारी खटाउने',
    step3Text:
      'खानेपानी, सडक, विद्युत वा सरसफाइको सम्बन्धित मर्मत टोलीलाई प्रत्यक्ष ट्र्याकिङसहित काम जिम्मा दिइन्छ।',
    step4Title: 'प्रमाणित समाधान',
    step4Text:
      'मर्मत सकिएपछि कर्मचारीले समाधान विवरण र फोटो अपलोड गर्छन् र प्रयोगकर्तालाई तुरुन्त सूचना पुग्छ।',
    catTitle: 'समस्याका श्रेणीहरू',
    catSubtitle: 'आफ्नो क्षेत्रका समस्या र समाधान संख्या हेर्न तलको कुनै पनि श्रेणी छान्नुहोस्।',
    reportsSuffix: 'रिपोर्ट',
    recentTitle: 'हालै दर्ता भएका सार्वजनिक समस्याहरू',
    recentSubtitle: 'SajiloFix प्रणालीबाट प्रत्यक्ष सार्वजनिक विवरणहरू। उजुरीकर्ताको निजी सम्पर्क सुरक्षित राखिन्छ।',
    viewAllIssues: 'सबै सार्वजनिक समस्याहरू हेर्नुहोस्',
    reportedPrefix: 'दर्ता मिति',
    impactTitle: 'स्थानीय समुदायमा पारदर्शी जवाफदेहिताका लागि निर्मित',
    impactSubtitle:
      'खानेपानी चुहावट, बिग्रिएको स्ट्रिटलाइट वा होस्टेल मर्मत—हरेक अवस्था परिवर्तनको समय र जानकारी सिधै उजुरीकर्तालाई पठाइन्छ।',

    // Contact Us
    contactKicker: 'सम्पर्क गर्नुहोस्',
    contactTitle: 'SajiloFix सँग सम्पर्कमा रहनुहोस्',
    contactSubtitle:
      'तपाईंको वडा, कलेज वा मर्मत टोलीलाई प्रणालीमा जोड्न चाहनुहुन्छ? हामीलाई सन्देश पठाउनुहोस्, हाम्रो टोलीले छिट्टै सम्पर्क गर्नेछ।',
    contactEmail: 'इमेल',
    contactPhone: 'फोन नम्बर',
    contactFormName: 'पूरा नाम',
    contactFormNamePh: 'तपाईंको पूरा नाम',
    contactFormEmail: 'इमेल ठेगाना',
    contactFormEmailPh: 'you@example.com',
    contactFormSubject: 'विषय',
    contactFormSubjectPh: 'हामी कसरी सहयोग गर्न सक्छौं?',
    contactFormMessage: 'सन्देश',
    contactFormMessagePh: 'तपाईंको जिज्ञासा वा सुझाव लेख्नुहोस्...',
    contactSend: 'सन्देश पठाउनुहोस्',
    contactSending: 'पठाइँदैछ...',

    // About
    aboutKicker: 'SajiloFix बारेमा',
    aboutTitle: 'दैनिक समुदायका लागि पारदर्शी मर्मत तथा व्यवस्थापन।',
    aboutSubtitle:
      'SajiloFix ले छरिएका फोन कल, कागजी अभिलेख र उत्तर नआएका सन्देशहरूलाई हटाएर एउटै व्यवस्थित प्रणालीमार्फत समस्या दर्तादेखि समाधानसम्म ट्र्याक गर्ने सुविधा दिन्छ।',
    aboutMissionTitle: 'हाम्रो लक्ष्य',
    aboutMissionBody:
      'हरेक नागरिक, विद्यार्थी र समुदाय सदस्यलाई प्रमाणसहित सार्वजनिक पूर्वाधार समस्या दर्ता गर्ने सहज माध्यम दिनु र टोलीलाई जरुरी समस्या प्राथमिकतामा राख्न सघाउनु।',
    aboutVisionTitle: 'हाम्रो दृष्टिकोण',
    aboutVisionBody:
      'यस्ता जवाफदेही टोल, क्याम्पस र स्थानीय निकाय निर्माण गर्नु जहाँ मर्मत समय सुधार हुँदै जान्छ र पारदर्शिताका कारण समुदायको विश्वास बढ्छ।',
    aboutWhoTitle: 'SajiloFix कसका लागि उपयोगी छ',
    aboutWho1Title: 'स्थानीय टोल तथा वडाहरू',
    aboutWho1Body: 'खानेपानी चुहावट, खाल्डाखुल्डी, फोहोर व्यवस्थापन, ढल निकास र स्ट्रिटलाइट समस्या ट्र्याक गर्नुहोस्।',
    aboutWho2Title: 'कलेज तथा क्याम्पसहरू',
    aboutWho2Body: 'विद्युत समस्या, इन्टरनेट अवरोध र पैदलमार्ग बत्ती मर्मत व्यवस्थापन गर्नुहोस्।',
    aboutWho3Title: 'होस्टेल तथा आवासीय क्षेत्र',
    aboutWho3Body: 'प्लम्बर, इलेक्ट्रिसियन र सरसफाइ कर्मचारीहरूसँग प्रमाणसहित समन्वय गर्नुहोस्।',
    contactOurTeam: 'हाम्रो टोलीसँग सम्पर्क गर्नुहोस्',

    // How It Works page
    hiwKicker: 'गुनासो प्रक्रिया',
    hiwTitle: 'SajiloFix ले समस्या दर्तादेखि समाधानसम्म कसरी ट्र्याक गर्छ',
    hiwSubtitle:
      'हरेक गुनासोको पूर्ण अवस्था इतिहास सुरक्षित रहन्छ, जसले नागरिक, कर्मचारी र व्यवस्थापक सबैलाई स्पष्ट जानकारी दिन्छ।',
    hiwCtaTitle: 'आज कुनै समस्या दर्ता गर्न चाहनुहुन्छ?',
    hiwCtaSubtitle: 'दुई मिनेटभन्दा कम समयमा गुनासो दर्ता गर्नुहोस् र हरेक अपडेट प्रत्यक्ष हेर्नुहोस्।',

    // Public Issues page
    issuesTitle: 'सार्वजनिक गुनासोहरू',
    issuesSubtitle:
      'समुदायले दर्ता गरेका समस्याहरू खोज्नुहोस् र समाधान प्रगति हेर्नुहोस्। निजी सम्पर्क विवरण कहिल्यै देखाइँदैन।',
    searchLabel: 'आईडी, शीर्षक वा शब्दबाट खोज्नुहोस्',
    searchPh: 'जस्तै: SF-2026-0001 वा खाल्डो',
    categoryLabel: 'श्रेणी',
    allCategories: 'सबै श्रेणीहरू',
    statusLabel: 'अवस्था',
    allStatuses: 'सबै अवस्थाहरू',
    locationLabel: 'स्थान',
    locationPh: 'वडा वा टोल',
    matchingSuffix: 'मिल्दा गुनासोहरू',
    clearFilters: 'फिल्टर हटाउनुहोस्',
    noIssuesFound: 'कुनै सार्वजनिक गुनासो भेटिएन',
    noIssuesHint: 'खोज शब्द, श्रेणी, अवस्था वा स्थान फिल्टर परिवर्तन गरी पुनः प्रयास गर्नुहोस्।',
    resetFilters: 'फिल्टर रिसेट गर्नुहोस्',
    prevPage: 'अघिल्लो',
    nextPage: 'अर्को',

    // Auth
    loginTitle: 'SajiloFix मा लग-इन गर्नुहोस्',
    loginSubtitle: 'आफ्नो ड्यासबोर्ड खोल्न प्रयोगकर्ता नाम वा इमेल प्रयोग गर्नुहोस्।',
    loginIdentifier: 'प्रयोगकर्ता नाम वा इमेल',
    loginPassword: 'पासवर्ड',
    loginRemember: 'मलाई ३० दिनसम्म लग-इन राख्नुहोस्',
    loginBtn: 'लग-इन',
    loginBusy: 'लग-इन हुँदैछ...',
    loginNewPrompt: 'SajiloFix मा नयाँ हुनुहुन्छ?',
    loginCreateLink: 'नागरिक खाता खोल्नुहोस्',
    demoTitle: 'डेमो वातावरण खाताहरू',
    demoSubtitle:
      'नागरिक, मर्मत कर्मचारी वा व्यवस्थापकको कार्यप्रणाली तुरुन्त परीक्षण गर्न तलको कुनै पनि खाता छान्नुहोस्।',
    useCredentials: 'विवरण भर्नुहोस्',
    regTitle: 'नागरिक खाता खोल्नुहोस्',
    regSubtitle: 'समस्या दर्ता गर्न, फोटो संलग्न गर्न र सूचना प्राप्त गर्न दर्ता गर्नुहोस्।',
    regUsername: 'प्रयोगकर्ता नाम',
    regPhone: 'फोन नम्बर',
    regAddress: 'ठेगाना वा समुदाय',
    regConfirmPassword: 'पासवर्ड पुष्टि गर्नुहोस्',
    regBtn: 'खाता खोल्नुहोस्',
    regBusy: 'खाता बन्दैछ...',
    regHavePrompt: 'पहिले नै खाता छ?',

    // Dashboard sidebar & common
    dashOverview: 'सारांश',
    dashComplaints: 'गुनासोहरू',
    dashUsersStaff: 'प्रयोगकर्ता र कर्मचारी',
    dashMessages: 'सन्देशहरू',
    dashNotifications: 'सूचनाहरू',
    dashProfile: 'प्रोफाइल',
    dashPublicSite: 'सार्वजनिक साइट',
    dashAssignedTasks: 'खटाइएका कामहरू',
    dashMyDashboard: 'मेरो ड्यासबोर्ड',
    dashReportProblem: 'समस्या दर्ता',
    dashNewReport: 'नयाँ रिपोर्ट',
    welcomeBack: 'स्वागत छ',
    citizenSubtitle: 'तपाईंले दर्ता गर्नुभएका हरेक सामुदायिक समस्याको प्रगति यहाँ हेर्नुहोस्।',
    reportNewBtn: 'नयाँ समस्या दर्ता गर्नुहोस्',
    statMyTotal: 'कुल रिपोर्ट',
    statMyPending: 'बाँकी रिपोर्ट',
    statMyProgress: 'प्रगतिमा',
    statMyResolved: 'समाधान भएका',
    myComplaintsTitle: 'मेरा गुनासोहरू',
    recentUpdatesTitle: 'हालका अपडेटहरू',
    viewAll: 'सबै हेर्नुहोस्',
    trackAction: 'ट्र्याक गर्नुहोस्',
    updateTaskAction: 'अपडेट गर्नुहोस्',
    manageAction: 'व्यवस्थापन',

    // Report Problem
    rpTitle: 'समस्या दर्ता गर्नुहोस्',
    rpSubtitle: 'छिटो समीक्षा र मर्मत टोली खटाउन स्पष्ट विवरण उपलब्ध गराउनुहोस्।',
    rpFieldTitle: 'समस्याको शीर्षक',
    rpFieldCat: 'श्रेणी',
    rpSelectCat: 'श्रेणी छान्नुहोस्',
    rpFieldPriority: 'प्राथमिकता स्तर',
    rpFieldDesc: 'विस्तृत विवरण',
    rpFieldLoc: 'स्थान',
    rpFieldDate: 'देखिएको मिति र समय',
    rpFieldMap: 'वैकल्पिक नक्सा स्थान (सही स्थान छान्न क्लिक गर्नुहोस्)',
    rpClearPin: 'चिन्ह हटाउनुहोस्',
    rpFieldPhoto: 'समस्याको फोटो (ऐच्छिक — JPG, PNG, वा WEBP, अधिकतम ४ MB)',
    rpUploadPrompt: 'फोटो अपलोड गर्न क्लिक गर्नुहोस्',
    rpPublicCheck:
      'यो गुनासो सार्वजनिक समस्याहरू पृष्ठमा देखाउन अनुमति दिनुहोस् (इमेल र फोन सधैं गोप्य रहनेछ)।',
    rpCancel: 'रद्द गर्नुहोस्',
    rpSubmit: 'गुनासो दर्ता गर्नुहोस्',
    rpSubmitting: 'दर्ता हुँदैछ...',

    // Statuses & Priorities
    statusPending: 'बाँकी',
    statusReviewed: 'समीक्षा गरिएको',
    statusAssigned: 'खटाइएको',
    statusInProgress: 'प्रगतिमा',
    statusResolved: 'समाधान भएको',
    statusRejected: 'अस्वीकृत',
    prioLow: 'न्यून',
    prioMedium: 'मध्यम',
    prioHigh: 'उच्च',
    prioCritical: 'अति जरुरी',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey) => string;
  statusLabel: (status: ComplaintStatus) => string;
  priorityLabel: (priority: ComplaintPriority) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'ne' ? 'ne' : 'en';
    } catch {
      return 'en';
    }
  });

  function setLang(next: Language) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';
  }, [lang]);

  function t(key: TranslationKey): string {
    return TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key];
  }

  function statusLabel(status: ComplaintStatus): string {
    switch (status) {
      case 'Pending':
        return t('statusPending');
      case 'Reviewed':
        return t('statusReviewed');
      case 'Assigned':
        return t('statusAssigned');
      case 'In Progress':
        return t('statusInProgress');
      case 'Resolved':
        return t('statusResolved');
      case 'Rejected':
        return t('statusRejected');
    }
  }

  function priorityLabel(priority: ComplaintPriority): string {
    switch (priority) {
      case 'Low':
        return t('prioLow');
      case 'Medium':
        return t('prioMedium');
      case 'High':
        return t('prioHigh');
      case 'Critical':
        return t('prioCritical');
    }
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, statusLabel, priorityLabel }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
