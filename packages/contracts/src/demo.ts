import type { CareRecord, Conversation, Memory, PatientSpace, TranscriptTurn } from "./index";
import { PATIENT_CAPABILITIES } from "./index";

// All names, conversations, and health details are fictional showcase content.
export const DEMO_TODAY = "2026-10-18";
const TIMEZONE = "America/New_York";

function at(date: string, time: string) {
  return new Date(`${date}T${time}:00-04:00`).getTime();
}

function turn(id: string, speaker: string, personId: string, start: number, end: number, text: string): TranscriptTurn {
  return { id, speaker, personId, start, end, text };
}

function conversation(
  id: string,
  title: string,
  summary: string,
  startedAt: string,
  duration: number,
  people: string[],
  turns: TranscriptTurn[],
): Conversation {
  return { id, title, summary, startedAt, duration, people, turns, state: "ready", audioAvailable: false, synthetic: true };
}

function memory(
  id: string,
  kind: Memory["kind"],
  title: string,
  text: string,
  localDate: string,
  conversationId: string,
  turnIds: string[],
  people: string[],
  plannedFor?: string,
): Memory {
  return { id, kind, title, text, localDate, conversationId, turnIds, people, ...(plannedFor ? { plannedFor } : {}) };
}

function record(value: Pick<CareRecord, "id" | "type" | "title" | "details"> & Partial<CareRecord>): CareRecord {
  return {
    scheduledAt: null,
    amount: null,
    currency: "USD",
    source: "demo",
    recurrence: "none",
    reminderTimes: [],
    reminderDays: [],
    reminderOffsets: [],
    remindersEnabled: false,
    timezone: TIMEZONE,
    canDelete: true,
    ...value,
  };
}

function demoNessieCost(id: string, title: string, merchant: string, amount: number, date: string, status: string, sharedWithPatient: boolean): CareRecord {
  return record({
    id, type: "care_cost", title, details: `${merchant} · recorded care expense`, scheduledAt: at(date, "12:00"), localDate: date,
    amount, source: "nessie_demo", status, sharedWithPatient,
  });
}

export const demoCareRecords: CareRecord[] = [
  record({
    id: "demo-appointment-primary-care", type: "appointment", title: "Primary-care visit · memory concerns",
    details: "West Village Health Center · plan to discuss recent difficulty keeping track of plans and repeated questions. No diagnosis recorded.",
    scheduledAt: at("2026-10-20", "10:30"),
  }),
  record({
    id: "demo-appointment-follow-up", type: "appointment", title: "Follow-up check-in",
    details: "West Village Health Center · follow-up to review questions and next steps with Chandler.",
    scheduledAt: at("2026-10-27", "11:00"),
  }),
  record({
    id: "demo-ride-primary-care", type: "ride", title: "Planned ride to primary care",
    details: "Chandler's apartment → West Village Health Center · planned route, not booked.",
    scheduledAt: at("2026-10-20", "10:00"), amount: 18,
  }),
  record({
    id: "demo-medication-review", type: "medication", title: "Medication list review",
    details: "Chandler plans to bring labeled containers for review with a clinician or pharmacist. Medication details are not confirmed.",
    scheduledAt: at("2026-10-18", "09:00"),
  }),
  record({
    id: "demo-medication-morning", type: "medication", title: "Morning medication",
    details: "Recorded schedule: one tablet at 8:00 AM. Medication name and source are not listed; review the label with a clinician or pharmacist.",
    scheduledAt: at("2026-10-18", "08:00"), recurrence: "daily", reminderTimes: ["08:00"],
  }),
  record({
    id: "demo-supplement-note", type: "medication", title: "Supplement note · label not checked",
    details: "Patient-reported note. Product label and dose have not been verified; this record does not recommend treatment.",
    scheduledAt: at("2026-10-18", "09:05"),
  }),
  record({
    id: "demo-care-cost-clinic", type: "care_cost", title: "Primary-care copay",
    details: "West Village Health Center · recorded care expense",
    scheduledAt: at("2026-10-16", "12:00"), amount: 30,
  }),
  record({
    id: "demo-care-cost-pharmacy", type: "care_cost", title: "Pharmacy label check",
    details: "West Village Pharmacy · recorded care expense",
    scheduledAt: at("2026-10-16", "12:05"), amount: 7.5,
  }),
  demoNessieCost("demo-bill-primary-care", "Primary-care copay", "West Village Health Center", 30, "2026-10-20", "upcoming", true),
  demoNessieCost("demo-bill-follow-up", "Follow-up visit copay", "West Village Health Center", 30, "2026-10-27", "upcoming", false),
  demoNessieCost("demo-purchase-pharmacy", "Label check supplies", "West Village Pharmacy", 7.5, "2026-10-16", "posted", true),
  demoNessieCost("demo-purchase-parking", "Clinic parking", "West Village Health Center", 8, "2026-10-16", "posted", true),
  demoNessieCost("demo-purchase-transit", "Ride to the clinic", "Village Car Service", 18, "2026-10-16", "posted", false),
  demoNessieCost("demo-transfer-family", "Family care contribution", "Monica Geller", 50, "2026-10-17", "completed", false),
];

export const demoSpace: PatientSpace = {
  id: "demo-chandler",
  name: "Chandler Bing",
  timezone: TIMEZONE,
  capabilities: PATIENT_CAPABILITIES,
  people: [
    { id: "chandler", name: "Chandler Bing", initials: "CB", relationship: "You · patient", enrollment: "not_enrolled", color: "green" },
    { id: "monica", name: "Monica Geller", initials: "MG", relationship: "Wife", enrollment: "not_enrolled", color: "blue" },
    { id: "ross", name: "Ross Geller", initials: "RO", relationship: "Brother-in-law", enrollment: "not_enrolled", color: "sand" },
    { id: "joey", name: "Joey Tribbiani", initials: "JT", relationship: "Best friend", enrollment: "not_enrolled", color: "blue" },
    { id: "rachel", name: "Rachel Green", initials: "RA", relationship: "Friend", enrollment: "not_enrolled", color: "sand" },
    { id: "phoebe", name: "Phoebe Buffay", initials: "PB", relationship: "Friend", enrollment: "not_enrolled", color: "green" },
  ],
  conversations: [
    conversation(
      "sunday-week-plan", "A plan for the week with Monica and Ross",
      "Chandler and Monica set a primary-care appointment for Tuesday; Chandler says he has asked about the time more than once and wants to discuss recent memory concerns.",
      "2026-10-18T15:00:00-04:00", 552, ["chandler", "monica", "ross"], [
        turn("sunday-1", "Monica Geller", "monica", 0, 14, "I put your primary-care visit in the calendar for Tuesday at 10:30. I can come with you."),
        turn("sunday-2", "Chandler Bing", "chandler", 18, 25, "What time is the appointment?"),
        turn("sunday-3", "Ross Geller", "ross", 29, 41, "Tuesday at 10:30. I sent the details to your phone, too."),
        turn("sunday-4", "Chandler Bing", "chandler", 45, 59, "Right. I've asked a couple of times this week, and it's starting to bother me."),
        turn("sunday-5", "Monica Geller", "monica", 64, 77, "We can write down what you've noticed and ask the clinician together."),
        turn("sunday-6", "Chandler Bing", "chandler", 81, 91, "That would help. I want to explain it in my own words."),
      ],
    ),
    conversation(
      "saturday-game-night", "Game night plans with Joey",
      "Joey reminds Chandler about a dinner plan. Chandler says he forgot they had discussed it and asks Joey to repeat the time.",
      "2026-10-17T10:15:00-04:00", 408, ["chandler", "joey"], [
        turn("saturday-1", "Joey Tribbiani", "joey", 0, 12, "You said you might come by after dinner. Should I save you a seat?"),
        turn("saturday-2", "Chandler Bing", "chandler", 16, 27, "I forgot we'd talked about that. Remind me what time?"),
        turn("saturday-3", "Joey Tribbiani", "joey", 31, 41, "Seven. I'll text you, too. No pressure."),
        turn("saturday-4", "Chandler Bing", "chandler", 45, 59, "Thanks, Joe. I've had a couple of moments like that lately, so the text helps."),
      ],
    ),
    conversation(
      "friday-appointment-note", "Monica helps make an appointment note",
      "Chandler asks the exact appointment-time question twice in one conversation and tells Monica he has had trouble holding on to recent plans.",
      "2026-10-16T11:30:00-04:00", 486, ["chandler", "monica"], [
        turn("friday-1", "Chandler Bing", "chandler", 0, 8, "What time is the appointment?"),
        turn("friday-2", "Monica Geller", "monica", 12, 25, "Tuesday at 10:30, at West Village Health Center."),
        turn("friday-3", "Chandler Bing", "chandler", 31, 39, "What time is the appointment?"),
        turn("friday-4", "Monica Geller", "monica", 44, 58, "Tuesday at 10:30. You asked me a few minutes ago, too. I can put it in your phone."),
        turn("friday-5", "Chandler Bing", "chandler", 63, 80, "Please. I've had a hard time holding on to plans lately. I'd like to ask the doctor about it."),
        turn("friday-6", "Monica Geller", "monica", 85, 96, "Of course. We can bring a short note, and you can decide what you want to share."),
      ],
    ),
    conversation(
      "thursday-walk", "A walk and a story with Phoebe",
      "Chandler loses his place while telling Phoebe a story and says that distractions have made it harder to keep his train of thought.",
      "2026-10-15T16:30:00-04:00", 420, ["chandler", "phoebe"], [
        turn("thursday-1", "Phoebe Buffay", "phoebe", 0, 12, "You were telling me about the movie, then paused. Want me to remind you where you were?"),
        turn("thursday-2", "Chandler Bing", "chandler", 16, 27, "Yes, I lost my place for a moment. I think I was juggling too many things."),
        turn("thursday-3", "Phoebe Buffay", "phoebe", 32, 43, "We can take it at your pace. I can jot down the part you wanted to remember."),
        turn("thursday-4", "Chandler Bing", "chandler", 47, 60, "Thanks. I'll make a note and bring it up at my appointment."),
      ],
    ),
    conversation(
      "wednesday-story", "Ross and the story Chandler lost",
      "Chandler briefly loses his train of thought while talking with Ross; they agree to keep the conversation relaxed and note it for the upcoming visit.",
      "2026-10-14T14:10:00-04:00", 366, ["chandler", "ross"], [
        turn("wednesday-1", "Chandler Bing", "chandler", 0, 12, "I was going to tell you about the building meeting, but I lost my train of thought."),
        turn("wednesday-2", "Ross Geller", "ross", 16, 27, "No rush. We can go back to it, or leave it for another time."),
        turn("wednesday-3", "Chandler Bing", "chandler", 31, 45, "That has happened a few times when I've been distracted. I might write it down for the doctor."),
        turn("wednesday-4", "Ross Geller", "ross", 49, 61, "I'll help you make a note if you want. You're the one who decides what goes in it."),
      ],
    ),
    conversation(
      "tuesday-dinner-plan", "Dinner plans with Joey",
      "Joey and Chandler confirm a dinner plan; Chandler asks Joey to repeat the time after losing track of their earlier conversation.",
      "2026-10-13T18:45:00-04:00", 330, ["chandler", "joey"], [
        turn("tuesday-1", "Joey Tribbiani", "joey", 0, 10, "Want to grab dinner tomorrow after I finish work?"),
        turn("tuesday-2", "Chandler Bing", "chandler", 14, 22, "Tomorrow? What time were we thinking?"),
        turn("tuesday-3", "Joey Tribbiani", "joey", 26, 36, "Around seven. I'll send you the address."),
        turn("tuesday-4", "Chandler Bing", "chandler", 40, 52, "Great. Text me so I have it in one place."),
      ],
    ),
    conversation(
      "monday-brunch", "Brunch plans with Rachel",
      "Rachel and Chandler make a Thursday brunch plan; Chandler asks for the time and chooses to save it in his phone.",
      "2026-10-12T13:00:00-04:00", 360, ["chandler", "rachel"], [
        turn("monday-1", "Rachel Green", "rachel", 0, 12, "I can meet you at Central Perk on Thursday before lunch."),
        turn("monday-2", "Chandler Bing", "chandler", 16, 23, "What time is brunch again?"),
        turn("monday-3", "Rachel Green", "rachel", 27, 37, "Noon on Thursday. I'll text you the details, too."),
        turn("monday-4", "Chandler Bing", "chandler", 41, 53, "Thanks. I'll put a note in my phone so I can find it."),
      ],
    ),
  ],
  memories: [
    memory("memory-appointment-note", "plan", "Bring a note to Tuesday's appointment", "Chandler plans to describe the recent difficulty keeping track of plans and repeated questions in his own words. No diagnosis is recorded.", "2026-10-18", "sunday-week-plan", ["sunday-4", "sunday-5", "sunday-6"], ["chandler", "monica"], "2026-10-20"),
    memory("memory-monica-visit", "plan", "Monica will come along", "Monica offered to accompany Chandler to the Tuesday primary-care visit; he agreed.", "2026-10-18", "sunday-week-plan", ["sunday-1", "sunday-5"], ["monica", "chandler"], "2026-10-20"),
    memory("memory-repeat-appointment", "reported_activity", "Asked about the appointment time more than once", "The Friday conversation contains the same exact appointment-time question twice. This records the wording, not its cause.", "2026-10-16", "friday-appointment-note", ["friday-1", "friday-3", "friday-5"], ["chandler", "monica"]),
    memory("memory-appointment-time", "personal_fact", "Primary-care appointment Tuesday at 10:30", "Monica and Chandler confirmed a Tuesday 10:30 appointment at West Village Health Center.", "2026-10-16", "friday-appointment-note", ["friday-2", "friday-4"], ["chandler", "monica"]),
    memory("memory-game-night", "reported_activity", "Forgot a game-night plan", "Chandler said he had forgotten that he and Joey discussed Saturday evening plans; Joey offered to text the details.", "2026-10-17", "saturday-game-night", ["saturday-1", "saturday-2", "saturday-3"], ["chandler", "joey"]),
    memory("memory-story-pause", "reported_activity", "Lost his place in a story", "Chandler told Phoebe he had briefly lost his place while telling a story and wanted to make a note for the upcoming visit.", "2026-10-15", "thursday-walk", ["thursday-1", "thursday-2", "thursday-4"], ["chandler", "phoebe"]),
    memory("memory-lost-train", "reported_activity", "Lost his train of thought with Ross", "Chandler told Ross he had lost his train of thought while discussing a building meeting.", "2026-10-14", "wednesday-story", ["wednesday-1", "wednesday-3"], ["chandler", "ross"]),
    memory("memory-phone-notes", "personal_fact", "Phone notes help keep plans together", "Chandler said it helps to save plans in one place and asked friends to text appointment and dinner details.", "2026-10-13", "tuesday-dinner-plan", ["tuesday-2", "tuesday-4"], ["chandler", "joey"]),
    memory("memory-brunch", "plan", "Brunch with Rachel on Thursday", "Rachel and Chandler planned to meet at Central Perk at noon on Thursday.", "2026-10-12", "monday-brunch", ["monday-1", "monday-3", "monday-4"], ["chandler", "rachel"], "2026-10-15"),
  ],
};
