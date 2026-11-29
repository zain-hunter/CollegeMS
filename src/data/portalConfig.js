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
    { group: "Campus", items: [
      item("announcements", "Announcements", "Megaphone"),
    ] },
  ],
  admin: [
    { group: "Overview", items: [item("dashboard", "Dashboard", "LayoutDashboard")] },
    { group: "Administration", items: [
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

export const moduleDefinitions = {
  profile: {
    title: "My profile",
    description: "Review your personal details and keep your campus profile up to date.",
    columns: [["name", "Name"], ["email", "Email"], ["department", "Department"], ["status", "Status"]],
    fields: [["name", "Full name", "text", true], ["email", "Email address", "email", true], ["department", "Department", "text", false], ["status", "Status", "select", true, ["Active", "Pending review"]]],
    records: [{ id: "P-1001", name: "Alex Morgan", email: "alex.morgan@college.edu", department: "Computer Science", status: "Active" }],
  },
  students: {
    title: "Students",
    description: "Browse enrollment records, student status, and academic details.",
    columns: [["id", "Student ID"], ["name", "Student"], ["program", "Program"], ["year", "Year"], ["attendance", "Attendance"], ["status", "Status"]],
    fields: [["name", "Student name", "text", true], ["program", "Program", "text", true], ["year", "Year", "number", true], ["attendance", "Attendance %", "number", false], ["status", "Status", "select", true, ["Active", "Pending", "On leave", "Inactive"]]],
    records: [{ id: "ST-24018", name: "Aisha Rahman", program: "Computer Science", year: 2, attendance: 94, status: "Active" }, { id: "ST-24027", name: "Daniel Kim", program: "Business Administration", year: 3, attendance: 88, status: "Active" }, { id: "ST-24036", name: "Sara Ahmed", program: "Computer Science", year: 1, attendance: 76, status: "Pending" }, { id: "ST-24042", name: "Noah Wilson", program: "Engineering", year: 4, attendance: 91, status: "Active" }, { id: "ST-24051", name: "Maya Patel", program: "Business Administration", year: 2, attendance: 82, status: "Active" }, { id: "ST-24062", name: "Omar Ali", program: "Engineering", year: 3, attendance: 67, status: "On leave" }],
  },
  teachers: {
    title: "Faculty",
    description: "Manage faculty profiles, assigned departments, and teaching status.",
    columns: [["id", "Staff ID"], ["name", "Faculty member"], ["department", "Department"], ["courses", "Assigned courses"], ["status", "Status"]],
    fields: [["name", "Full name", "text", true], ["department", "Department", "text", true], ["courses", "Assigned courses", "text", false], ["status", "Status", "select", true, ["Active", "On leave", "Inactive"]]],
    records: [{ id: "FC-0104", name: "Dr. Priya Shah", department: "Computer Science", courses: 3, status: "Active" }, { id: "FC-0122", name: "Prof. Michael Chen", department: "Engineering", courses: 2, status: "Active" }, { id: "FC-0138", name: "Dr. Fatima Noor", department: "Business", courses: 4, status: "On leave" }, { id: "FC-0141", name: "James Rivera", department: "Computer Science", courses: 2, status: "Active" }],
  },
  courses: {
    title: "Courses & subjects",
    description: "Manage course catalogs, teaching assignments, and enrolled sections.",
    columns: [["id", "Course code"], ["name", "Course"], ["department", "Department"], ["instructor", "Instructor"], ["students", "Students"], ["status", "Status"]],
    fields: [["name", "Course name", "text", true], ["department", "Department", "text", true], ["instructor", "Instructor", "text", false], ["students", "Enrolled students", "number", false], ["status", "Status", "select", true, ["Active", "Draft", "Completed"]]],
    records: [{ id: "CS-204", name: "Data Structures", department: "Computer Science", instructor: "Dr. Priya Shah", students: 42, status: "Active" }, { id: "BA-118", name: "Principles of Accounting", department: "Business", instructor: "Dr. Fatima Noor", students: 36, status: "Active" }, { id: "EN-306", name: "Applied Mathematics", department: "Engineering", instructor: "Prof. Michael Chen", students: 28, status: "Active" }, { id: "CS-312", name: "Database Systems", department: "Computer Science", instructor: "James Rivera", students: 31, status: "Draft" }],
  },
  attendance: {
    title: "Attendance",
    description: "Review attendance and record class participation.",
    columns: [["date", "Date"], ["student", "Student"], ["course", "Class / course"], ["status", "Attendance"], ["markedBy", "Marked by"]],
    fields: [["date", "Date", "date", true], ["student", "Student", "text", true], ["course", "Class / course", "text", true], ["status", "Attendance", "select", true, ["Present", "Absent", "Late", "Leave", "Excused"]], ["markedBy", "Marked by", "text", false]],
    records: [{ id: "AT-0081", date: "2025-11-18", student: "Aisha Rahman", course: "Data Structures", status: "Present", markedBy: "Dr. Priya Shah" }, { id: "AT-0082", date: "2025-11-18", student: "Daniel Kim", course: "Data Structures", status: "Late", markedBy: "Dr. Priya Shah" }, { id: "AT-0083", date: "2025-11-18", student: "Sara Ahmed", course: "Database Systems", status: "Absent", markedBy: "James Rivera" }, { id: "AT-0084", date: "2025-11-19", student: "Noah Wilson", course: "Applied Mathematics", status: "Present", markedBy: "Prof. Michael Chen" }],
  },
  assignments: {
    title: "Assignments",
    description: "Create coursework, track due dates, and review submissions.",
    columns: [["id", "Reference"], ["name", "Assignment"], ["course", "Course"], ["due", "Due date"], ["submissions", "Submissions"], ["status", "Status"]],
    fields: [["name", "Assignment title", "text", true], ["course", "Course", "text", true], ["due", "Due date", "date", true], ["submissions", "Submissions", "number", false], ["status", "Status", "select", true, ["Open", "Grading", "Closed"]]],
    records: [{ id: "AS-031", name: "Linked list implementation", course: "Data Structures", due: "2025-12-05", submissions: 31, status: "Open" }, { id: "AS-032", name: "Database normalization", course: "Database Systems", due: "2025-12-08", submissions: 18, status: "Grading" }, { id: "AS-033", name: "Case study: regional market", course: "Principles of Accounting", due: "2025-12-11", submissions: 24, status: "Open" }],
  },
  submissions: {
    title: "Assignment submissions",
    description: "Submit coursework and keep track of your submitted work and feedback.",
    columns: [["id", "Submission"], ["assignment", "Assignment"], ["course", "Course"], ["submitted", "Submitted on"], ["file", "Work file"], ["status", "Status"]],
    fields: [["assignment", "Assignment title", "text", true], ["course", "Course", "text", true], ["submitted", "Submitted on", "date", true], ["file", "File name or link", "text", true], ["status", "Status", "select", true, ["Submitted", "Late", "Draft"]]],
    records: [{ id: "SUB-031", assignment: "Linked list implementation", course: "Data Structures", submitted: "2025-11-18", file: "linked-list.zip", status: "Submitted" }, { id: "SUB-032", assignment: "Database normalization", course: "Database Systems", submitted: "2025-11-17", file: "normalization.pdf", status: "Grading" }, { id: "SUB-033", assignment: "Case study: regional market", course: "Principles of Accounting", submitted: "2025-11-15", file: "market-case.docx", status: "Late" }],
  },
  results: {
    title: "Marks & results",
    description: "Review assessment outcomes and manage result publication.",
    columns: [["id", "Student ID"], ["student", "Student"], ["course", "Course"], ["grade", "Grade"], ["score", "Score"], ["status", "Status"]],
    fields: [["student", "Student", "text", true], ["course", "Course", "text", true], ["grade", "Grade", "select", true, ["A", "A-", "B+", "B", "C", "In progress"]], ["score", "Score (%)", "number", true], ["status", "Publication", "select", true, ["Draft", "Verified", "Published"]]],
    records: [{ id: "ST-24018", student: "Aisha Rahman", course: "Data Structures", grade: "A", score: 92, status: "Published" }, { id: "ST-24027", student: "Daniel Kim", course: "Principles of Accounting", grade: "B+", score: 86, status: "Published" }, { id: "ST-24036", student: "Sara Ahmed", course: "Database Systems", grade: "B", score: 81, status: "Verified" }],
  },
  timetable: {
    title: "Timetable",
    description: "See the weekly class schedule and assigned teaching rooms.",
    columns: [["day", "Day"], ["time", "Time"], ["course", "Class / course"], ["room", "Room"], ["instructor", "Instructor"], ["status", "Status"]],
    fields: [["day", "Day", "select", true, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]], ["time", "Time", "text", true], ["course", "Class / course", "text", true], ["room", "Room", "text", true], ["instructor", "Instructor", "text", false], ["status", "Status", "select", true, ["Scheduled", "Changed", "Cancelled"]]],
    records: [{ id: "TT-101", day: "Monday", time: "09:00 – 10:30", course: "Data Structures", room: "Block A · 204", instructor: "Dr. Priya Shah", status: "Scheduled" }, { id: "TT-102", day: "Tuesday", time: "11:00 – 12:30", course: "Database Systems", room: "Block C · 102", instructor: "James Rivera", status: "Scheduled" }, { id: "TT-103", day: "Thursday", time: "13:00 – 14:30", course: "Applied Mathematics", room: "Block B · 305", instructor: "Prof. Michael Chen", status: "Changed" }],
  },
  classes: {
    title: "Classes",
    description: "View sections, class sizes, assigned subjects, and instructors.",
    columns: [["id", "Section"], ["name", "Class"], ["course", "Course"], ["instructor", "Instructor"], ["students", "Students"], ["status", "Status"]],
    fields: [["name", "Class name", "text", true], ["course", "Course", "text", true], ["instructor", "Instructor", "text", true], ["students", "Students", "number", false], ["status", "Status", "select", true, ["Active", "Scheduled", "Completed"]]],
    records: [{ id: "SEC-CS2A", name: "Year 2 · Section A", course: "Data Structures", instructor: "Dr. Priya Shah", students: 42, status: "Active" }, { id: "SEC-CS3B", name: "Year 3 · Section B", course: "Database Systems", instructor: "James Rivera", students: 31, status: "Active" }, { id: "SEC-EN4A", name: "Year 4 · Section A", course: "Applied Mathematics", instructor: "Prof. Michael Chen", students: 28, status: "Scheduled" }],
  },
  examinations: {
    title: "Examinations",
    description: "Coordinate examination dates, venues, and result workflows.",
    columns: [["id", "Exam ID"], ["name", "Examination"], ["course", "Course"], ["date", "Date"], ["venue", "Venue"], ["status", "Status"]],
    fields: [["name", "Examination name", "text", true], ["course", "Course", "text", true], ["date", "Date", "date", true], ["venue", "Venue", "text", true], ["status", "Status", "select", true, ["Scheduled", "In progress", "Results pending", "Published"]]],
    records: [{ id: "EX-2025-21", name: "Fall midterm", course: "Data Structures", date: "2025-12-02", venue: "Hall A", status: "Scheduled" }, { id: "EX-2025-22", name: "Fall midterm", course: "Applied Mathematics", date: "2025-12-04", venue: "Hall C", status: "Scheduled" }, { id: "EX-2025-23", name: "Fall final", course: "Principles of Accounting", date: "2025-12-16", venue: "Hall B", status: "Results pending" }],
  },
  invoices: {
    title: "Invoices & challans",
    description: "Review fee statements, balances, and payment status.",
    columns: [["id", "Invoice"], ["student", "Student"], ["term", "Term"], ["amount", "Amount"], ["due", "Due date"], ["status", "Status"]],
    fields: [["student", "Student", "text", true], ["term", "Term", "text", true], ["amount", "Amount", "number", true], ["due", "Due date", "date", true], ["status", "Status", "select", true, ["Paid", "Pending", "Overdue", "Review requested"]]],
    records: [{ id: "INV-2025-1482", student: "Aisha Rahman", term: "Fall 2025", amount: 1250, due: "2025-12-01", status: "Paid" }, { id: "INV-2025-1483", student: "Daniel Kim", term: "Fall 2025", amount: 1250, due: "2025-12-01", status: "Pending" }, { id: "INV-2025-1484", student: "Sara Ahmed", term: "Fall 2025", amount: 1120, due: "2025-11-15", status: "Overdue" }],
  },
  payments: {
    title: "Payments",
    description: "Record and verify student payments and receipts.",
    columns: [["id", "Payment ID"], ["student", "Student"], ["method", "Method"], ["amount", "Amount"], ["date", "Date"], ["status", "Status"]],
    fields: [["student", "Student", "text", true], ["method", "Payment method", "select", true, ["Bank transfer", "Card", "Cash", "Online"]], ["amount", "Amount", "number", true], ["date", "Payment date", "date", true], ["status", "Verification", "select", true, ["Verified", "Pending review", "Rejected"]]],
    records: [{ id: "PAY-7812", student: "Aisha Rahman", method: "Bank transfer", amount: 1250, date: "2025-11-15", status: "Verified" }, { id: "PAY-7813", student: "Daniel Kim", method: "Online", amount: 600, date: "2025-11-17", status: "Pending review" }, { id: "PAY-7814", student: "Maya Patel", method: "Card", amount: 1250, date: "2025-11-18", status: "Verified" }],
  },
  fees: {
    title: "Fee structures",
    description: "Maintain published fee schedules by program and academic term.",
    columns: [["id", "Fee code"], ["name", "Fee structure"], ["program", "Program"], ["amount", "Amount"], ["term", "Term"], ["status", "Status"]],
    fields: [["name", "Fee structure", "text", true], ["program", "Program", "text", true], ["amount", "Amount", "number", true], ["term", "Academic term", "text", true], ["status", "Status", "select", true, ["Active", "Draft", "Archived"]]],
    records: [{ id: "FEE-CS-25", name: "Undergraduate tuition", program: "Computer Science", amount: 1250, term: "Fall 2025", status: "Active" }, { id: "FEE-BA-25", name: "Undergraduate tuition", program: "Business Administration", amount: 1120, term: "Fall 2025", status: "Active" }, { id: "FEE-LIB-25", name: "Library services", program: "All programs", amount: 85, term: "Fall 2025", status: "Draft" }],
  },
  admissions: {
    title: "Applications",
    description: "Track applicants from initial review through enrollment.",
    columns: [["id", "Application"], ["name", "Applicant"], ["program", "Program"], ["submitted", "Submitted"], ["reviewer", "Reviewer"], ["status", "Status"]],
    fields: [["name", "Applicant name", "text", true], ["program", "Program", "text", true], ["submitted", "Submitted on", "date", true], ["reviewer", "Assigned reviewer", "text", false], ["status", "Application status", "select", true, ["New", "Under review", "Documents needed", "Accepted", "Declined"]]],
    records: [{ id: "APP-25091", name: "Lina Hassan", program: "Computer Science", submitted: "2025-11-18", reviewer: "Nadia Farouk", status: "Under review" }, { id: "APP-25092", name: "Ethan Brown", program: "Engineering", submitted: "2025-11-17", reviewer: "Nadia Farouk", status: "Documents needed" }, { id: "APP-25093", name: "Mina Park", program: "Business Administration", submitted: "2025-11-16", reviewer: "Sam Lee", status: "Accepted" }],
  },
  employees: {
    title: "Employee records",
    description: "Maintain staff profiles, work areas, and employment status.",
    columns: [["id", "Employee ID"], ["name", "Employee"], ["department", "Department"], ["role", "Role"], ["startDate", "Start date"], ["status", "Status"]],
    fields: [["name", "Employee name", "text", true], ["department", "Department", "text", true], ["role", "Job title", "text", true], ["startDate", "Start date", "date", true], ["status", "Status", "select", true, ["Active", "On leave", "Onboarding", "Inactive"]]],
    records: [{ id: "EMP-0108", name: "Nadia Farouk", department: "Admissions", role: "Admissions Officer", startDate: "2022-08-15", status: "Active" }, { id: "EMP-0114", name: "Sam Lee", department: "Human Resources", role: "HR Coordinator", startDate: "2023-01-09", status: "Active" }, { id: "EMP-0125", name: "Imran Yousuf", department: "Finance", role: "Accounts Officer", startDate: "2021-06-02", status: "On leave" }],
  },
  payroll: {
    title: "Payroll",
    description: "Review monthly payroll runs and employee payment status.",
    columns: [["id", "Payroll run"], ["employee", "Employee"], ["month", "Period"], ["amount", "Net amount"], ["date", "Pay date"], ["status", "Status"]],
    fields: [["employee", "Employee", "text", true], ["month", "Period", "text", true], ["amount", "Net amount", "number", true], ["date", "Pay date", "date", true], ["status", "Status", "select", true, ["Processed", "Pending approval", "On hold"]]],
    records: [{ id: "PR-2025-11-01", employee: "Nadia Farouk", month: "November 2025", amount: 3450, date: "2025-11-28", status: "Processed" }, { id: "PR-2025-11-02", employee: "Sam Lee", month: "November 2025", amount: 2980, date: "2025-11-28", status: "Pending approval" }, { id: "PR-2025-11-03", employee: "Imran Yousuf", month: "November 2025", amount: 3150, date: "2025-11-28", status: "On hold" }],
  },
  leave: {
    title: "Leave applications",
    description: "Review time-off requests and their approval status.",
    columns: [["id", "Request"], ["name", "Requested by"], ["type", "Leave type"], ["start", "Start date"], ["end", "End date"], ["status", "Status"]],
    fields: [["name", "Requested by", "text", true], ["type", "Leave type", "select", true, ["Annual", "Sick", "Personal", "Academic"]], ["start", "Start date", "date", true], ["end", "End date", "date", true], ["status", "Status", "select", true, ["Pending review", "Approved", "Declined"]]],
    records: [{ id: "LV-0512", name: "Dr. Fatima Noor", type: "Annual", start: "2025-12-08", end: "2025-12-12", status: "Pending review" }, { id: "LV-0513", name: "James Rivera", type: "Personal", start: "2025-12-03", end: "2025-12-03", status: "Approved" }, { id: "LV-0514", name: "Aisha Rahman", type: "Academic", start: "2025-12-15", end: "2025-12-16", status: "Pending review" }],
  },
  approvals: {
    title: "Approvals",
    description: "Review requests waiting for an authorized decision.",
    columns: [["id", "Request"], ["name", "Item"], ["requestedBy", "Requested by"], ["submitted", "Submitted"], ["status", "Status"]],
    fields: [["name", "Request item", "text", true], ["requestedBy", "Requested by", "text", true], ["submitted", "Submitted on", "date", true], ["status", "Status", "select", true, ["Pending", "Approved", "Declined"]]],
    records: [{ id: "APR-1041", name: "Fall results · Computer Science", requestedBy: "Examination Office", submitted: "2025-11-19", status: "Pending" }, { id: "APR-1042", name: "Department equipment request", requestedBy: "HOD · Engineering", submitted: "2025-11-18", status: "Pending" }, { id: "APR-1043", name: "Leave request · James Rivera", requestedBy: "Human Resources", submitted: "2025-11-17", status: "Approved" }],
  },
  announcements: {
    title: "Announcements",
    description: "Publish campus notices and keep your community informed.",
    columns: [["id", "Notice"], ["name", "Title"], ["audience", "Audience"], ["date", "Published"], ["author", "Author"], ["status", "Status"]],
    fields: [["name", "Announcement title", "text", true], ["audience", "Audience", "select", true, ["Everyone", "Students", "Faculty", "Staff"]], ["date", "Publish date", "date", true], ["author", "Author", "text", false], ["status", "Status", "select", true, ["Published", "Draft", "Scheduled"]]],
    records: [{ id: "AN-091", name: "Fall examination timetable published", audience: "Students", date: "2025-11-19", author: "Examination Office", status: "Published" }, { id: "AN-092", name: "Campus library hours extended", audience: "Everyone", date: "2025-11-18", author: "Library Services", status: "Published" }, { id: "AN-093", name: "Faculty development workshop", audience: "Faculty", date: "2025-11-20", author: "Human Resources", status: "Scheduled" }],
  },
  notifications: {
    title: "Notifications",
    description: "Review recent updates and important reminders.",
    columns: [["id", "Reference"], ["name", "Notification"], ["date", "Received"], ["category", "Category"], ["status", "Status"]],
    fields: [["name", "Notification", "text", true], ["date", "Received on", "date", true], ["category", "Category", "select", true, ["Academic", "Finance", "Campus", "System"]], ["status", "Status", "select", true, ["Unread", "Read"]]],
    records: [{ id: "NT-601", name: "Your Fall midterm schedule is available", date: "2025-11-19", category: "Academic", status: "Unread" }, { id: "NT-602", name: "Fee payment receipt verified", date: "2025-11-18", category: "Finance", status: "Read" }, { id: "NT-603", name: "Library hours have been updated", date: "2025-11-17", category: "Campus", status: "Unread" }],
  },
  messages: {
    title: "Messages",
    description: "Keep campus conversations and follow-ups organized.",
    columns: [["id", "Thread"], ["name", "Subject"], ["with", "With"], ["date", "Last update"], ["status", "Status"]],
    fields: [["name", "Subject", "text", true], ["with", "Recipient", "text", true], ["date", "Last update", "date", true], ["status", "Status", "select", true, ["Open", "Replied", "Archived"]]],
    records: [{ id: "MSG-222", name: "Question about course materials", with: "Dr. Priya Shah", date: "2025-11-19", status: "Open" }, { id: "MSG-223", name: "Payment receipt confirmation", with: "Finance Office", date: "2025-11-18", status: "Replied" }, { id: "MSG-224", name: "Advising appointment request", with: "Student Services", date: "2025-11-17", status: "Open" }],
  },
  complaints: {
    title: "Complaints & requests",
    description: "Track campus concerns, service requests, and resolution progress.",
    columns: [["id", "Case"], ["name", "Subject"], ["submittedBy", "Submitted by"], ["date", "Submitted"], ["assignee", "Assigned to"], ["status", "Status"]],
    fields: [["name", "Subject", "text", true], ["submittedBy", "Submitted by", "text", true], ["date", "Submitted on", "date", true], ["assignee", "Assigned to", "text", false], ["status", "Status", "select", true, ["New", "In progress", "Resolved", "Closed"]]],
    records: [{ id: "CS-0311", name: "Classroom projector not working", submittedBy: "Aisha Rahman", date: "2025-11-19", assignee: "Campus Services", status: "In progress" }, { id: "CS-0312", name: "Request for academic advising", submittedBy: "Daniel Kim", date: "2025-11-18", assignee: "Student Services", status: "New" }, { id: "CS-0313", name: "Update contact information", submittedBy: "Maya Patel", date: "2025-11-15", assignee: "Registrar", status: "Resolved" }],
  },
  departments: {
    title: "Departments",
    description: "View academic departments, faculty counts, and program health.",
    columns: [["id", "Code"], ["name", "Department"], ["head", "Department head"], ["faculty", "Faculty"], ["students", "Students"], ["status", "Status"]],
    fields: [["name", "Department name", "text", true], ["head", "Department head", "text", true], ["faculty", "Faculty count", "number", false], ["students", "Student count", "number", false], ["status", "Status", "select", true, ["Active", "Review", "Inactive"]]],
    records: [{ id: "DPT-CS", name: "Computer Science", head: "Dr. Priya Shah", faculty: 18, students: 324, status: "Active" }, { id: "DPT-EN", name: "Engineering", head: "Prof. Michael Chen", faculty: 22, students: 291, status: "Active" }, { id: "DPT-BA", name: "Business Administration", head: "Dr. Fatima Noor", faculty: 16, students: 278, status: "Review" }],
  },
  reports: {
    title: "Reports & analytics",
    description: "Explore operational summaries and exportable institutional reports.",
    columns: [["id", "Report"], ["name", "Report name"], ["category", "Category"], ["updated", "Last updated"], ["owner", "Owner"], ["status", "Status"]],
    fields: [["name", "Report name", "text", true], ["category", "Category", "select", true, ["Academic", "Finance", "Admissions", "Human Resources"]], ["updated", "Last updated", "date", true], ["owner", "Owner", "text", false], ["status", "Status", "select", true, ["Ready", "Processing", "Archived"]]],
    records: [{ id: "RPT-2025-11", name: "Fall attendance summary", category: "Academic", updated: "2025-11-19", owner: "Academic Office", status: "Ready" }, { id: "RPT-2025-12", name: "Fee collection overview", category: "Finance", updated: "2025-11-18", owner: "Finance Office", status: "Ready" }, { id: "RPT-2025-13", name: "Application conversion report", category: "Admissions", updated: "2025-11-17", owner: "Admissions Office", status: "Processing" }],
  },
  documents: {
    title: "Documents & certificates",
    description: "Organize verification documents and certificate requests.",
    columns: [["id", "Document"], ["name", "Document name"], ["owner", "Owner"], ["type", "Type"], ["date", "Updated"], ["status", "Status"]],
    fields: [["name", "Document name", "text", true], ["owner", "Owner", "text", true], ["type", "Document type", "select", true, ["Transcript", "Certificate", "Identity", "Application"]], ["date", "Updated on", "date", true], ["status", "Status", "select", true, ["Verified", "Pending review", "Issued", "Needs update"]]],
    records: [{ id: "DOC-901", name: "Official transcript request", owner: "Aisha Rahman", type: "Transcript", date: "2025-11-19", status: "Pending review" }, { id: "DOC-902", name: "Enrollment verification", owner: "Daniel Kim", type: "Certificate", date: "2025-11-18", status: "Issued" }, { id: "DOC-903", name: "Admission identity documents", owner: "Lina Hassan", type: "Identity", date: "2025-11-17", status: "Verified" }],
  },
  library: {
    title: "Library",
    description: "Keep track of library holdings, availability, and circulation.",
    columns: [["id", "Catalog ID"], ["name", "Title"], ["author", "Author"], ["category", "Category"], ["copies", "Copies"], ["status", "Status"]],
    fields: [["name", "Book title", "text", true], ["author", "Author", "text", true], ["category", "Category", "text", true], ["copies", "Available copies", "number", true], ["status", "Status", "select", true, ["Available", "Low stock", "On loan"]]],
    records: [{ id: "LIB-1204", name: "Introduction to Algorithms", author: "T. Cormen", category: "Computer Science", copies: 8, status: "Available" }, { id: "LIB-1328", name: "Principles of Management", author: "A. Rao", category: "Business", copies: 2, status: "Low stock" }, { id: "LIB-1415", name: "Linear Algebra and Its Applications", author: "G. Strang", category: "Mathematics", copies: 5, status: "Available" }],
  },
  transport: {
    title: "Transport",
    description: "Review campus vehicles, routes, and assigned capacity.",
    columns: [["id", "Route"], ["name", "Route name"], ["vehicle", "Vehicle"], ["driver", "Driver"], ["capacity", "Capacity"], ["status", "Status"]],
    fields: [["name", "Route name", "text", true], ["vehicle", "Vehicle", "text", true], ["driver", "Driver", "text", true], ["capacity", "Capacity", "number", true], ["status", "Status", "select", true, ["Active", "Full", "Maintenance"]]],
    records: [{ id: "RT-01", name: "North campus loop", vehicle: "Bus 08", driver: "Hassan Malik", capacity: 42, status: "Active" }, { id: "RT-02", name: "Riverside express", vehicle: "Bus 12", driver: "Luca Rossi", capacity: 36, status: "Full" }, { id: "RT-03", name: "West district shuttle", vehicle: "Van 04", driver: "Mariam Said", capacity: 18, status: "Maintenance" }],
  },
  inventory: {
    title: "Inventory",
    description: "Monitor campus equipment, stock levels, and service status.",
    columns: [["id", "Asset ID"], ["name", "Item"], ["category", "Category"], ["location", "Location"], ["quantity", "Quantity"], ["status", "Status"]],
    fields: [["name", "Item name", "text", true], ["category", "Category", "text", true], ["location", "Location", "text", true], ["quantity", "Quantity", "number", true], ["status", "Status", "select", true, ["In stock", "Low stock", "Assigned", "Maintenance"]]],
    records: [{ id: "INV-4431", name: "Laptop · teaching pool", category: "IT equipment", location: "Block A", quantity: 24, status: "In stock" }, { id: "INV-4432", name: "Projector · Lecture Hall 2", category: "Audio visual", location: "Block B", quantity: 1, status: "Maintenance" }, { id: "INV-4433", name: "Lab safety kits", category: "Laboratory", location: "Science Lab", quantity: 3, status: "Low stock" }],
  },
  events: {
    title: "Events & academic calendar",
    description: "Coordinate important academic dates and campus events.",
    columns: [["id", "Event"], ["name", "Event name"], ["date", "Date"], ["location", "Location"], ["organizer", "Organizer"], ["status", "Status"]],
    fields: [["name", "Event name", "text", true], ["date", "Event date", "date", true], ["location", "Location", "text", true], ["organizer", "Organizer", "text", false], ["status", "Status", "select", true, ["Scheduled", "Registration open", "Completed", "Cancelled"]]],
    records: [{ id: "EV-118", name: "Fall research showcase", date: "2025-12-03", location: "Innovation Centre", organizer: "Research Office", status: "Registration open" }, { id: "EV-119", name: "Winter commencement", date: "2025-12-18", location: "Main Auditorium", organizer: "Registrar", status: "Scheduled" }, { id: "EV-120", name: "Faculty development day", date: "2025-12-09", location: "Conference Hall", organizer: "Human Resources", status: "Scheduled" }],
  },
  "system-settings": {
    title: "System settings",
    description: "Review configurable workspace preferences and campus defaults.",
    columns: [["id", "Setting"], ["name", "Preference"], ["value", "Value"], ["updated", "Last updated"], ["status", "Status"]],
    fields: [["name", "Preference", "text", true], ["value", "Value", "text", true], ["updated", "Last updated", "date", true], ["status", "Status", "select", true, ["Enabled", "Disabled"]]],
    records: [{ id: "CFG-001", name: "Academic year", value: "2025–2026", updated: "2025-08-01", status: "Enabled" }, { id: "CFG-002", name: "Student portal", value: "Available", updated: "2025-09-10", status: "Enabled" }, { id: "CFG-003", name: "Result publication", value: "Approval required", updated: "2025-10-14", status: "Enabled" }],
  },
  "audit-log": {
    title: "Audit activity",
    description: "Review sample administrative activity. Production audit data must come from the API.",
    columns: [["id", "Event ID"], ["name", "Activity"], ["actor", "Actor"], ["date", "Date"], ["category", "Area"], ["status", "Outcome"]],
    fields: [["name", "Activity", "text", true], ["actor", "Actor", "text", true], ["date", "Date", "date", true], ["category", "Area", "text", true], ["status", "Outcome", "select", true, ["Success", "Review required"]]],
    records: [{ id: "AUD-7091", name: "Fall results approved", actor: "Principal", date: "2025-11-19", category: "Academics", status: "Success" }, { id: "AUD-7092", name: "Fee receipt verified", actor: "Accountant", date: "2025-11-18", category: "Finance", status: "Success" }, { id: "AUD-7093", name: "Application document updated", actor: "Admission Officer", date: "2025-11-17", category: "Admissions", status: "Review required" }],
  },
};

export const getRole = (roleId) => roles.find((role) => role.id === roleId);

export const getNavItems = (roleId) =>
  (navigation[roleId] || []).flatMap((group) => group.items);

export const isRoleAllowed = (roleId, moduleId) =>
  moduleId === "dashboard" || moduleId === "profile" || getNavItems(roleId).some((entry) => entry.id === moduleId);

export const isReadOnlyForRole = (roleId, moduleId) => {
  if (roleId === "student") return !["submissions", "leave", "messages", "complaints", "documents"].includes(moduleId);
  if (roleId === "teacher") return !["attendance", "assignments", "results", "leave", "messages"].includes(moduleId);
  if (roleId === "principal" || roleId === "vice_principal" || roleId === "hod") {
    return ["students", "teachers", "courses", "attendance", "examinations", "results", "invoices", "reports", "departments", "timetable", "classes"].includes(moduleId);
  }
  if (roleId === "exam_officer") return !["examinations", "results", "documents"].includes(moduleId);
  if (roleId === "admission_officer") return !["admissions", "students", "documents"].includes(moduleId);
  if (roleId === "accountant") return !["invoices", "payments", "fees", "students"].includes(moduleId);
  if (roleId === "hr_officer") return !["employees", "teachers", "payroll", "leave", "documents"].includes(moduleId);
  return ["audit-log"].includes(moduleId);
};

export const dashboardByRole = {
  student: {
    welcome: "Here’s what’s happening with your studies this week.",
    metrics: [["Attendance", "94%", "+2.4%", "up"], ["Current GPA", "3.72", "+0.08", "up"], ["Enrolled courses", "6", "This semester", "neutral"], ["Assignments due", "3", "Next 7 days", "warning"]],
  },
  teacher: {
    welcome: "Your classes, student progress, and teaching tasks at a glance.",
    metrics: [["Classes today", "4", "Across 3 subjects", "neutral"], ["Students", "128", "Across your classes", "up"], ["Attendance marked", "86%", "+4.1%", "up"], ["To grade", "12", "Due this week", "warning"]],
  },
  principal: {
    welcome: "An at-a-glance view of academics and campus operations.",
    metrics: [["Enrolled students", "2,486", "+8.2%", "up"], ["Faculty members", "186", "+12 this term", "up"], ["Average attendance", "91.4%", "+1.8%", "up"], ["Pending approvals", "8", "Needs your review", "warning"]],
  },
  vice_principal: {
    welcome: "Monitor attendance, academic operations, and approvals.",
    metrics: [["Student attendance", "91.4%", "+1.8%", "up"], ["Faculty present", "96.2%", "Today", "up"], ["Classes monitored", "74", "This week", "neutral"], ["Operational requests", "6", "Awaiting review", "warning"]],
  },
  hod: {
    welcome: "Keep your department’s teaching, attendance, and workload on track.",
    metrics: [["Department students", "324", "+16 this term", "up"], ["Faculty members", "18", "2 on leave", "neutral"], ["Average attendance", "93.1%", "+2.2%", "up"], ["Review queue", "4", "Needs attention", "warning"]],
  },
  admission_officer: {
    welcome: "Manage applicants and keep this term’s admission pipeline moving.",
    metrics: [["New applications", "142", "+18.5%", "up"], ["In review", "38", "12 need documents", "warning"], ["Accepted", "76", "This intake", "up"], ["Enrolled", "51", "This term", "neutral"]],
  },
  accountant: {
    welcome: "Track tuition, receipts, and outstanding balances.",
    metrics: [["Collected", "$284,650", "+12.4%", "up"], ["Outstanding", "$36,420", "Across 84 invoices", "warning"], ["Verified today", "28", "+6 from yesterday", "up"], ["Payment requests", "7", "Awaiting review", "warning"]],
  },
  hr_officer: {
    welcome: "Keep employee records, leave, and payroll coordinated.",
    metrics: [["Employees", "186", "+4 this term", "up"], ["Present today", "172", "92.5% of staff", "up"], ["Leave requests", "9", "3 need review", "warning"], ["Payroll status", "Ready", "November run", "neutral"]],
  },
  exam_officer: {
    welcome: "Coordinate examinations, verify marks, and publish results.",
    metrics: [["Upcoming exams", "18", "Next 30 days", "neutral"], ["Date sheets ready", "92%", "2 in review", "up"], ["Marks submitted", "78%", "+11% this week", "up"], ["Results to verify", "5", "Awaiting review", "warning"]],
  },
  admin: {
    welcome: "Your campus systems and services at a glance.",
    metrics: [["Active students", "2,486", "Across 8 programs", "up"], ["Faculty & staff", "186", "Across 12 departments", "neutral"], ["Open requests", "14", "4 require attention", "warning"], ["System health", "Healthy", "All services online", "up"]],
  },
};

export const activityFeed = [
  { title: "Fall midterm schedule updated", detail: "Examination Office · 12 minutes ago", icon: "CalendarDays", color: "violet" },
  { title: "New student application received", detail: "Admissions · 34 minutes ago", icon: "UserPlus", color: "blue" },
  { title: "Payment receipt verified", detail: "Finance Office · 1 hour ago", icon: "BadgeCheck", color: "green" },
  { title: "Attendance report is ready", detail: "Academic Office · 2 hours ago", icon: "ChartNoAxesCombined", color: "amber" },
];

export const chartData = [
  { day: "Mon", attendance: 88, enrollment: 66 },
  { day: "Tue", attendance: 93, enrollment: 72 },
  { day: "Wed", attendance: 87, enrollment: 61 },
  { day: "Thu", attendance: 96, enrollment: 79 },
  { day: "Fri", attendance: 91, enrollment: 70 },
  { day: "Sat", attendance: 78, enrollment: 56 },
  { day: "Sun", attendance: 85, enrollment: 63 },
];

