const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Event = require("./models/Event");

// Test accounts required by the exam paper.
const USERS = [
  { username: "student1", name: "Student One", role: "student" },
  { username: "student2", name: "Student Two", role: "student" },
  { username: "staff1", name: "Staff One", role: "staff" },
];
const PASSWORD = "pass1234";

// [name, location, days from today, start hour (UTC), length in hours, seats, description]
const EVENTS = [
  ["Tech Seminar: Life After Graduation", "Main Auditorium", 21, 5, 3, 120, "Alumni working in software talk about first jobs, interviews and what they wish they had learned earlier."],
  ["Web Development Bootcamp", "Computer Lab 3", 24, 4, 6, 30, "A full-day hands-on session: build and deploy a small Next.js application from an empty folder."],
  ["Machine Learning Study Circle", "Seminar Room B", 28, 9, 2, 25, "Weekly reading group. This session covers decision trees and how to evaluate a classifier."],
  ["Final Year Project Clinic", "Seminar Room A", 31, 6, 2, 2, "Bring your proposal and get direct feedback from two supervisors. Only a couple of seats."],
  ["Inter-Department Debate", "Main Auditorium", 35, 7, 3, 150, "Four departments, one motion. The audience votes for the winning side."],
  ["Career Fair Preparation", "Career Centre", 38, 5, 2, 40, "CV review and mock interviews before the spring career fair."],
  ["Database Design Workshop", "Computer Lab 1", 42, 4, 4, 28, "From ER diagram to indexes: design a schema and measure your queries."],
  ["Cyber Security Awareness Day", "Main Auditorium", 45, 5, 4, 200, "Phishing demos, password managers and a short capture-the-flag game for beginners."],
  ["Photography Walk", "Main Gate", 49, 3, 3, 15, "A guided morning walk around campus. Phone cameras are welcome."],
  ["Mobile App Showcase", "Exhibition Hall", 53, 6, 4, 80, "Students demo the apps they built this semester and take questions."],
  ["Mathematics Olympiad Training", "Room C-204", 57, 8, 2, 35, "Problem-solving practice for the national round, led by the maths society."],
  ["Entrepreneurship Talk", "Business Incubation Centre", 60, 9, 2, 60, "Two founders explain how they found their first ten customers."],
  ["Git and GitHub Basics", "Computer Lab 2", 63, 4, 3, 30, "Branches, pull requests and how to recover from the mistakes everyone makes."],
  ["Blood Donation Camp", "Health Centre", 66, 4, 6, 100, "Organised with the city blood bank. Reserve a seat to avoid waiting."],
];

/** Fills an empty database. Upserts keep it safe if two instances start together. */
async function seedIfEmpty() {
  if ((await User.estimatedDocumentCount()) > 0) return false;
  await Promise.all([User.init(), Event.init()]);

  const today = new Date();
  await Event.bulkWrite(
    EVENTS.map(([name, location, days, hour, hours, seats, description]) => {
      const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days, hour);
      return {
        updateOne: {
          filter: { name },
          update: {
            $setOnInsert: {
              description,
              location,
              startTime: new Date(start),
              endTime: new Date(start + hours * 3_600_000),
              totalSeats: seats,
              availableSeats: seats,
            },
          },
          upsert: true,
        },
      };
    }),
  );

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  await User.bulkWrite(
    USERS.map(({ username, ...rest }) => ({
      updateOne: { filter: { username }, update: { $setOnInsert: { ...rest, passwordHash } }, upsert: true },
    })),
  );
  return true;
}

module.exports = { seedIfEmpty };
