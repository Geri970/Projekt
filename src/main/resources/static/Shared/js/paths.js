// paths.js – az oldalak és fájlok címei egy helyen.
// A címeket a projekt gyökeréhez viszonyítjuk (nem az éppen megnyitott oldalhoz), ezért
// ugyanaz a cím bármelyik panelből jó, és ha egy oldal helye változik, csak ide kell nyúlni.

// Ez a fájl a Shared/js mappában van, a projekt gyökere két szinttel feljebb
const PROJECT_ROOT = new URL('../../', import.meta.url);

// Oldalak kulcsa -> a projekt gyökeréhez viszonyított útvonal.
// Új oldal elkészültekor ide kell felvenni (a menü addig "hamarosan" állapotban marad).
const PAGES = {
  login: 'Login_Panel/login.html',
  register: 'Registration_Panel/register.html',
  studentHome: 'Student_Panel/home.html',
  studentClubs: 'Student_Panel/clubs.html',
  studentClubDetail: 'Student_Panel/club-detail.html',
  studentApplications: 'Student_Panel/applications.html',
  studentRatings: 'Student_Panel/ratings.html',
  studentProfile: 'Profile_Panel/profile.html',
  schoolJoin: 'School_Panel/school-join.html',
  schoolForm: 'School_Panel/school-form.html',
  schoolInvite: 'School_Panel/invite.html',
  adminDashboard: 'Admin_Panel/dashboard.html',
  adminRequests: 'Admin_Panel/requests.html',
  adminSchools: 'Admin_Panel/schools.html',
  adminUsers: 'Admin_Panel/users.html',
  adminLog: 'Admin_Panel/log.html',
  adminSecurity: 'Admin_Panel/security.html',
  teacherProfile: 'Profile_Panel/profile.html',
  teacherDashboard: 'Teacher_Panel/dashboard.html',
  teacherUsers: 'Teacher_Panel/users.html',
  teacherClubs: 'Teacher_Panel/clubs.html',
  teacherClubForm: 'Teacher_Panel/club-form.html',
  teacherApplications: 'Teacher_Panel/applications.html',
  teacherNotices: 'Teacher_Panel/notices.html',
  teacherStats: 'Teacher_Panel/stats.html',
  teacherStatsClubs: 'Teacher_Panel/stats-clubs.html',
  teacherStatsStudents: 'Teacher_Panel/stats-students.html',
  teacherStatsApplications: 'Teacher_Panel/stats-applications.html',
  teacherStatsRatings: 'Teacher_Panel/stats-ratings.html',
  teacherStatsPopularity: 'Teacher_Panel/stats-popularity.html',
  teacherStatsCategories: 'Teacher_Panel/stats-categories.html',
  teacherStatsSchedule: 'Teacher_Panel/stats-schedule.html',
  teacherStatsNotices: 'Teacher_Panel/stats-notices.html',
  teacherStatsReport: 'Teacher_Panel/stats-report.html',
  teacherStatsTeachers: 'Teacher_Panel/stats-teachers.html',
};

export function hasPage(pageKey) {
  return pageKey in PAGES;
}

export function pageUrl(pageKey) {
  return new URL(PAGES[pageKey], PROJECT_ROOT).href;
}

export function iconUrl(iconName) {
  return new URL(`Shared/assets/icons/icons.svg#${iconName}`, PROJECT_ROOT).href;
}

// Egy avatar-kép címe az avatar-sprite-ban (a kulcsok: avatar-options.js)
export function avatarUrl(avatarKey) {
  return new URL(`Shared/assets/avatars/avatars.svg#${avatarKey}`, PROJECT_ROOT).href;
}

export function assetUrl(relativePath) {
  return new URL(`Shared/assets/${relativePath}`, PROJECT_ROOT).href;
}
