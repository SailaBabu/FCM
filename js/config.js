/*
 * Centralised faculty configuration.
 * ---------------------------------------------------------------
 * Everything that is specific to ONE faculty member lives here.
 * To personalise this site for someone else, edit this file and the
 * files inside /materials. No HTML, CSS or app.js changes are needed.
 *
 * Leave a value empty ("" or []) to hide it on the website.
 */
window.FCM_CONFIG = {
  college: {
    name: "Viswajyothi College of Engineering and Technology",
    shortName: "VJCET",
    website: "https://vjcet.org/",
    logo: "assets/college-logo.png"          // replace with the official logo
  },

  faculty: {
    name: "Saila B",
    designation: "Assistant Professor",
    department: "Computer Science and Engineering",
    qualifications: "M.Tech",
    experience: "One year",
    photo: "assets/faculty-photo.jpg",        // replace with your photograph
    bio: "",                                  // short biography (hidden while empty)
    expertise: ["Java"],
    researchInterests: ["Cyber Security"],
    publicationCount: 1,                      // number of publications (0 hides it)
    publications: [],                         // optional: list of full citations
    achievements: [],                         // optional: list of achievements
    contact: {
      email: "saila@vjcet.org",
      phone: ""                               // optional
    },
    links: {
      linkedin: "",                           // optional full URL
      scholar: ""                             // optional full URL
    }
  },

  site: {
    title: "",                                // empty = "<Faculty name> | Faculty Resource Portal"
    welcomeMessage: "Welcome Students",
    currentAcademicYear: "2026-2027",         // decides what is "current" and what is "archived"
    theme: {
      primary: "#1d4ed8",                     // blue
      accent: "#e11d48",                      // rose red
      primaryOnDark: "#7aa2ff",               // lighter shades used in dark mode
      accentOnDark: "#fb7185"
    }
  },

  /* Display names for material categories. Unknown categories still work:
     they are shown with a title-cased version of their key. Order = display order. */
  categories: {
    "syllabus": "Syllabus",
    "modules": "Module Materials",
    "presentations": "Presentations",
    "assignments": "Assignments",
    "lab-materials": "Lab Manuals",
    "sample-programs": "Sample Programs",
    "internal-examinations": "Internal Examination Question Papers",
    "previous-university-papers": "Previous University Question Papers",
    "references": "Reference Materials",
    "additional-resources": "Additional Resources"
  }
};
