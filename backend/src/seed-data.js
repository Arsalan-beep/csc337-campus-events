// The events of a new, empty store. Dates count from the day it is created.
// [name, category, location, days from today, start hour (UTC), length in hours, seats, description]
const EVENTS = [
  ["Tech Seminar: Life After Graduation", "career", "Main Auditorium", 21, 5, 3, 120, "Alumni working in software talk about first jobs, interviews and what they wish they had learned earlier."],
  ["Web Development Bootcamp", "workshop", "Computer Lab 3", 24, 4, 6, 30, "A full-day hands-on session: build and deploy a small Next.js application from an empty folder."],
  ["Machine Learning Study Circle", "talk", "Seminar Room B", 28, 9, 2, 25, "Weekly reading group. This session covers decision trees and how to evaluate a classifier."],
  ["Final Year Project Clinic", "workshop", "Seminar Room A", 31, 6, 2, 2, "Bring your proposal and get direct feedback from two supervisors. Only a couple of seats."],
  ["Inter-Department Debate", "competition", "Main Auditorium", 35, 7, 3, 150, "Four departments, one motion. The audience votes for the winning side."],
  ["Career Fair Preparation", "career", "Career Centre", 38, 5, 2, 40, "CV review and mock interviews before the spring career fair."],
  ["Database Design Workshop", "workshop", "Computer Lab 1", 42, 4, 4, 28, "From ER diagram to indexes: design a schema and measure your queries."],
  ["Cyber Security Awareness Day", "talk", "Main Auditorium", 45, 5, 4, 200, "Phishing demos, password managers and a short capture-the-flag game for beginners."],
  ["Photography Walk", "community", "Main Gate", 49, 3, 3, 15, "A guided morning walk around campus. Phone cameras are welcome."],
  ["Mobile App Showcase", "competition", "Exhibition Hall", 53, 6, 4, 80, "Students demo the apps they built this semester and take questions."],
  ["Mathematics Olympiad Training", "competition", "Room C-204", 57, 8, 2, 35, "Problem-solving practice for the national round, led by the maths society."],
  ["Entrepreneurship Talk", "career", "Business Incubation Centre", 60, 9, 2, 60, "Two founders explain how they found their first ten customers."],
  ["Git and GitHub Basics", "workshop", "Computer Lab 2", 63, 4, 3, 30, "Branches, pull requests and how to recover from the mistakes everyone makes."],
  ["Blood Donation Camp", "community", "Health Centre", 66, 4, 6, 100, "Organised with the city blood bank. Reserve a seat to avoid waiting."],
];

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function createSeed(today = new Date()) {
  const events = EVENTS.map(([name, category, location, days, hour, hours, totalSeats, description]) => {
    const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days, hour);
    return {
      id: slug(name),
      name,
      category,
      description,
      location,
      startTime: new Date(start).toISOString(),
      endTime: new Date(start + hours * 3_600_000).toISOString(),
      totalSeats,
    };
  });
  return { events, bookings: [] };
}

module.exports = { createSeed };
