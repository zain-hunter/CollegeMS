export const roles = [
  { id: "student", label: "Student", portal: "Student portal", initials: "ST" },
  { id: "teacher", label: "Teacher", portal: "Teacher portal", initials: "TC" },
  { id: "principal", label: "Principal", portal: "Management portal", initials: "PR" },
  { id: "vice_principal", label: "Vice Principal", portal: "Management portal", initials: "VP" },
  { id: "hod", label: "Head of Department", portal: "Management portal", initials: "HD" },
  { id: "admission_officer", label: "Admission Officer", portal: "Administration portal", initials: "AD" },
  { id: "accountant", label: "Accountant", portal: "Administration portal", initials: "AC" },
  { id: "hr_officer", label: "HR Officer", portal: "Administration portal", initials: "HR" },
  { id: "exam_officer", label: "Examination Officer", portal: "Administration portal", initials: "EX" },
  { id: "admin", label: "System Administrator", portal: "Administration portal", initials: "SA" },
];

const item = (id, label, icon) => ({ id, label, icon });

export const navigation = {
  student: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "My academics", items: [
      item("profile", "My profile", "UserRound"),
      item("courses", "My courses", "BookOpen"),
      item("attendance", "Attendance", "CalendarCheck"),
      item("submissions", "Assignments", "ClipboardList"),
      item("results", "Results & transcript", "Award"),
      item("timetable", "Timetable", "CalendarDays"),
    ] },
    { group: "Campus life", items: [
      item("invoices", "Fees & payments", "CreditCard"),
      item("notifications", "Notifications", "Bell"),
      item("announcements", "Announcements", "Megaphone"),
      item("messages", "Messages", "MessageCircle"),
      item("complaints", "Help & requests", "LifeBuoy"),
      item("leave", "Leave applications", "CalendarClock"),
    ] },
  ],
  teacher: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Teaching", items: [
      item("profile", "My profile", "UserRound"),
      item("courses", "My subjects", "BookOpen"),
      item("classes", "My classes", "UsersRound"),
      item("timetable", "Timetable", "CalendarDays"),
      item("attendance", "Attendance", "CalendarCheck"),
      item("assignments", "Assignments", "ClipboardList"),
      item("examinations", "Examinations", "FileText"),
      item("results", "Marks & results", "Award"),
    ] },
    { group: "Campus life", items: [
      item("leave", "Leave applications", "CalendarClock"),
      item("notifications", "Notifications", "Bell"),
      item("announcements", "Announcements", "Megaphone"),
      item("messages", "Messages", "MessageCircle"),
    ] },
  ],
  principal: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Institution", items: [
      item("students", "Students", "GraduationCap"),
      item("teachers", "Faculty", "UsersRound"),
      item("departments", "Departments", "Building2"),
      item("courses", "Academic programs", "BookOpen"),
      item("attendance", "Attendance", "CalendarCheck"),
      item("results", "Examination results", "Award"),
      item("invoices", "Financial overview", "CreditCard"),
      item("approvals", "Approvals", "BadgeCheck"),
      item("reports", "Institutional reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("announcements", "Announcements", "Megaphone"),
      item("complaints", "Complaints", "LifeBuoy"),
      item("events", "Events & calendar", "CalendarDays"),
    ] },
  ],
  vice_principal: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Academic operations", items: [
      item("students", "Students", "GraduationCap"),
      item("teachers", "Faculty", "UsersRound"),
      item("attendance", "Attendance", "CalendarCheck"),
      item("timetable", "Timetable", "CalendarDays"),
      item("departments", "Departments", "Building2"),
      item("approvals", "Operational approvals", "BadgeCheck"),
      item("complaints", "Discipline & complaints", "LifeBuoy"),
      item("reports", "Performance reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("announcements", "Announcements", "Megaphone"),
      item("events", "Academic calendar", "CalendarDays"),
    ] },
  ],
  hod: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Department", items: [
      item("students", "Department students", "GraduationCap"),
      item("teachers", "Faculty & workload", "UsersRound"),
      item("courses", "Subject allocation", "BookOpen"),
      item("classes", "Classes", "School"),
      item("timetable", "Department timetable", "CalendarDays"),
      item("attendance", "Attendance", "CalendarCheck"),
      item("examinations", "Examination review", "FileText"),
      item("reports", "Department reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("approvals", "Approvals", "BadgeCheck"),
      item("announcements", "Announcements", "Megaphone"),
    ] },
  ],
  admission_officer: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Admissions", items: [
      item("admissions", "Applications", "FileUser"),
      item("students", "Student enrollment", "GraduationCap"),
      item("courses", "Programs", "BookOpen"),
      item("documents", "Document verification", "Files"),
      item("reports", "Merit lists & reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("announcements", "Announcements", "Megaphone"),
      item("messages", "Messages", "MessageCircle"),
    ] },
  ],
  accountant: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Finance", items: [
      item("invoices", "Invoices & challans", "ReceiptText"),
      item("payments", "Payments", "CreditCard"),
      item("fees", "Fee structures", "BadgeDollarSign"),
      item("students", "Student accounts", "GraduationCap"),
      item("reports", "Financial reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("announcements", "Announcements", "Megaphone"),
      item("messages", "Messages", "MessageCircle"),
    ] },
  ],
  hr_officer: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "People", items: [
      item("employees", "Employee records", "UsersRound"),
      item("teachers", "Faculty records", "GraduationCap"),
      item("payroll", "Payroll", "WalletCards"),
      item("leave", "Leave management", "CalendarClock"),
      item("reports", "HR reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [
      item("documents", "Documents", "Files"),
      item("announcements", "Announcements", "Megaphone"),
    ] },
  ],
  exam_officer: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Examinations", items: [
      item("examinations", "Exam schedules", "FileText"),
      item("results", "Marks & results", "Award"),
      item("students", "Roll numbers", "GraduationCap"),
      item("courses", "Courses & subjects", "BookOpen"),
      item("documents", "Date sheets & slips", "Files"),
      item("reports", "Examination reports", "ChartNoAxesCombined"),
    ] },
    { group: "Campus", items: [item("announcements", "Announcements", "Megaphone")] },
  ],
  admin: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Administration", items: [
      item("users", "User accounts", "UsersRound"),
      item("students", "Students", "GraduationCap"),
      item("teachers", "Teachers", "UsersRound"),
      item("departments", "Departments", "Building2"),
      item("courses", "Courses & programs", "BookOpen"),
      item("admissions", "Admissions", "FileUser"),
      item("employees", "Employees & HR", "ContactRound"),
      item("examinations", "Examinations", "FileText"),
      item("results", "Results", "Award"),
      item("invoices", "Fees & invoices", "CreditCard"),
      item("approvals", "Approvals", "BadgeCheck"),
    ] },
    { group: "Campus services", items: [
      item("library", "Library", "LibraryBig"),
      item("transport", "Transport", "BusFront"),
      item("inventory", "Inventory", "Boxes"),
      item("documents", "Documents & certificates", "Files"),
      item("complaints", "Complaints", "LifeBuoy"),
      item("events", "Events", "CalendarDays"),
      item("announcements", "Notices & announcements", "Megaphone"),
      item("system-settings", "System settings", "Settings2"),
      item("audit-log", "Audit activity", "ScrollText"),
    ] },
  ],
};

export const getRole = (roleId) => roles.find((role) => role.id === roleId);

export const getNavItems = (roleId) =>
  (navigation[roleId] || []).flatMap((group) => group.items);

export const isRoleAllowed = (roleId, moduleId) =>
  moduleId === "dashboard" ||
  moduleId === "profile" ||
  getNavItems(roleId).some((entry) => entry.id === moduleId);
