// Accounts are a fixed list: the exam defines the test users and there is no registration.
// Every password is "pass1234", stored as a bcrypt hash.
const passwordHash = "$2b$10$oKgTcBMEUhQDOOXVGjpCyOCVn6eImC0Cq/iUnBDQ.CFRSvVqxaAfC";

const users = [
  { username: "student1", name: "Student One", role: "student", passwordHash },
  { username: "student2", name: "Student Two", role: "student", passwordHash },
  { username: "staff1", name: "Staff One", role: "staff", passwordHash },
];

const findUser = (username) => users.find((u) => u.username === username);

module.exports = { findUser };
