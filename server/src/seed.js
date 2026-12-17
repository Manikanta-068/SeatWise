const User = require('./models/User');
const Building = require('./models/Building');
const Hall = require('./models/Hall');
const Department = require('./models/Department');
const Subject = require('./models/Subject');
const Student = require('./models/Student');
const Exam = require('./models/Exam');
const SeatAllocation = require('./models/SeatAllocation');
const { allocateSeats } = require('./utils/seatAllocator');

async function seedIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  console.log('Seeding SeatWise demo data...');

  const departments = await Department.insertMany([
    { name: 'Computer Science & Engineering', code: 'CSE', color: '#2563eb' },
    { name: 'Electronics & Communication', code: 'ECE', color: '#059669' },
    { name: 'Mechanical Engineering', code: 'ME', color: '#d97706' },
    { name: 'Civil Engineering', code: 'CE', color: '#7c3aed' },
  ]);

  const [cse, ece, me, ce] = departments;

  const subjects = await Subject.insertMany([
    { code: 'CS301', name: 'Data Structures & Algorithms', department: cse._id, semester: 3 },
    { code: 'CS302', name: 'Database Management Systems', department: cse._id, semester: 3 },
    { code: 'EC301', name: 'Digital Signal Processing', department: ece._id, semester: 3 },
    { code: 'ME301', name: 'Thermodynamics', department: me._id, semester: 3 },
    { code: 'CE301', name: 'Structural Analysis', department: ce._id, semester: 3 },
  ]);

  const buildings = await Building.insertMany([
    { name: 'Turing Academic Block', code: 'TAB', floors: 3, description: 'Main engineering examination complex' },
    { name: 'Ramanujan Science Wing', code: 'RSW', floors: 2, description: 'North campus lecture halls' },
  ]);

  const halls = await Hall.insertMany([
    { name: 'Hall A-101', code: 'TAB-101', building: buildings[0]._id, floor: 1, rows: 5, cols: 6, unavailableSeats: ['R1-C1'] },
    { name: 'Hall A-201', code: 'TAB-201', building: buildings[0]._id, floor: 2, rows: 6, cols: 6, unavailableSeats: [] },
    { name: 'Hall B-102', code: 'RSW-102', building: buildings[1]._id, floor: 1, rows: 4, cols: 5, unavailableSeats: [] },
    { name: 'Hall B-202', code: 'RSW-202', building: buildings[1]._id, floor: 2, rows: 5, cols: 5, unavailableSeats: [] },
  ]);

  // Create 48 students (12 per department) so branch separation works cleanly
  const studentDocs = [];
  const firstNames = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Ananya', 'Vikram', 'Sneha', 'Arjun', 'Priya', 'Karan', 'Nisha'];
  const lastNames = ['Sharma', 'Patel', 'Nair', 'Reddy', 'Verma', 'Iyer', 'Gupta', 'Menon', 'Joshi', 'Rao', 'Singh', 'Das'];

  departments.forEach((dept, dIdx) => {
    for (let i = 1; i <= 12; i++) {
      const num = String(i).padStart(3, '0');
      const roll = `24${dept.code}${num}`;
      const name = `${firstNames[(i + dIdx) % firstNames.length]} ${lastNames[(i * 2 + dIdx) % lastNames.length]}`;
      studentDocs.push({
        rollNumber: roll,
        name,
        email: `${roll.toLowerCase()}@seatwise.edu`,
        department: dept._id,
        semester: 3,
        subjects: [subjects[0]._id, subjects[dIdx + 1]?._id].filter(Boolean),
      });
    }
  });

  const students = await Student.insertMany(studentDocs);

  // Demo users
  await User.create([
    { name: 'Dr. Elena Vance (Admin)', email: 'admin@seatwise.edu', password: 'Password123!', role: 'admin' },
    { name: 'Prof. Marcus Cole (Officer)', email: 'officer@seatwise.edu', password: 'Password123!', role: 'officer' },
    { name: students[0].name, email: 'student@seatwise.edu', password: 'Password123!', role: 'student', rollNumber: students[0].rollNumber },
  ]);

  // Exam 1: Published & Locked
  const exam1Students = students.slice(0, 36); // 12 CSE + 12 ECE + 12 ME
  const exam1Halls = [halls[0], halls[1]];
  const populatedStudents = await Student.find({ _id: { $in: exam1Students.map((s) => s._id) } }).populate('department');

  const { allocations, summary } = allocateSeats({
    students: populatedStudents,
    halls: exam1Halls,
  });

  const exam1 = await Exam.create({
    title: 'Mid-Semester Common Engineering Exam',
    subject: subjects[0]._id,
    date: '2026-12-22',
    startTime: '09:30',
    endTime: '12:30',
    halls: exam1Halls.map((h) => h._id),
    students: exam1Students.map((s) => s._id),
    status: 'published',
    publishedAt: new Date(),
    allocationSummary: summary,
  });

  await SeatAllocation.insertMany(allocations.map((a) => ({ ...a, exam: exam1._id })));

  // Exam 2: Draft (ready for officer to allocate & test visual planner)
  await Exam.create({
    title: 'End-Semester Core Assessment',
    subject: subjects[1]._id,
    date: '2026-12-24',
    startTime: '14:00',
    endTime: '17:00',
    halls: [halls[0]._id, halls[2]._id],
    students: students.map((s) => s._id),
    status: 'draft',
  });

  console.log('Seeded 4 departments, 2 buildings, 4 halls, 48 students, 3 users, and 2 exams.');
}

module.exports = { seedIfEmpty };
